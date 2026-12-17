<!-- Dokumentiert reproduzierbare Android- und JVM-Messungen der ersten Entwicklungswelle. -->
# Performance-Baseline

Messung vom 14.12.2026 auf dem Windows-Entwicklungsrechner. Der
Release-Testbuild für `Sticker_Test` enthält den JS-Stand von `36cdd04`
und die in Arbeit befindliche Änderung der Papierkorbtransaktion aus #219.
Die APK ist x86_64, lokal mit dem Debug-Schlüssel signiert und enthält
weder R8-Minifizierung noch Ressourcenschrumpfung.
SHA-256 der gemessenen APK ist
`1813aabd20c29c9e2c1571a034c68a1e9d8d2f4f715073d84330aecf7d30192a`.
Emulator `sdk_gphone64_x86_64`, API 34, 1080 × 2400 px, 420 dpi.
Das Onboarding war abgeschlossen. Zwei synthetische leere Packs Alpha
und Beta waren für den Gestentest angelegt.

| Messung | Wert |
| --- | --- |
| Kaltstarts bis Androids `TotalTime` | 702, 527, 503, 451, 487, 469 ms. Median der letzten fünf 487 ms. |
| 20 Tab-Wechsel | 802 Frames. `gfxinfo` p50 27 ms, p95 36 ms, p99 40 ms. |
| Jank | 2 von 802 nach aktueller Android-Metrik. Legacy-Auswertung 801 von 802. |
| Speicher nach den Tab-Wechseln | 137.842 KiB PSS, 229.044 KiB RSS. |
| Thread-CPU im separaten 20-s-Trace | RenderThread 5.598,4 ms, Android-Hauptthread 1.321,4 ms, Hermes-JS-Thread 588,5 ms. |
| Statischer Export, JVM | 17,69 ms im Median, 16.174 Byte. |
| Animierter GIF-Export, JVM | 118,65 ms im Median, 29.852 Byte, 5 von 12 Eingabeframes. |
| Cache bereinigen, JVM | 55,19 ms im Median. 50 von 100 Dateien entfernt. |

Die Android-Statistik enthält Eingabe- und Renderlatenz. Die alte und die
aktuelle Jank-Metrik bewerten diese verschieden. `TotalTime` erfasst den
Start aus Sicht der Activity. Das Skript prüft die Navigation zusätzlich
über den Accessibility-Baum. Für Gerätetempo, Displayrate, Akku und
Videodekodierung bleibt eine Messung auf Geräten offen. Die Messung
lief während anderer lokaler Testprozesse. Vergleiche benötigen denselben
Buildtyp, vergleichbare Last und einen frisch eingerichteten Emulator.

## Wiederholung

1. Einen Testbuild wie im Emulator-Job der
   [PR-Checks](../.github/workflows/pr-checks.yml) bauen und auf dem
   gewünschten Testprofil installieren. Onboarding und Hinweise schließen.
   Auf dem Tab „Erstellen“ beginnen. In PowerShell Gradle-Argumente mit
   Punkten im Eigenschaftsnamen jeweils einzeln quotieren.
2. `ANDROID_SERIAL` auf das Testprofil setzen. Mit ADB im Pfad
   `python .github/android_profile.py <Ausgabeordner> --trace` ausführen.
   Das Skript schreibt Kaltstarts, `gfxinfo`, `meminfo` und einen Perfetto-Trace.
   In Trace Processor die Dauer positiver `sched.dur`-Zeilen pro Thread
   des App-Prozesses summieren. Der JS-Thread hieß `mqt_v_js`.
3. In `android/` den JVM-Test mit
   `./gradlew :app:testDebugUnitTest --rerun --tests '*PerformanceBaselineTest' --max-workers=2`
   ausführen. Die Mediane aus Durchlauf 1 bis 5 berechnen. Für den
   animierten Export entsteht ein 128×128-GIF mit zwölf Frames à 100 ms.
   Gemessen wird vom Einlesen bis zum WebP im Speicher. Der Export
   reduziert Frames bei Bedarf, um die WhatsApp-Grenze einzuhalten.
   Pack-Speicherung ist außerhalb der Messung. Die statische und die
   Cache-Fixture entsprechen dem [Sprint-Testplan](Testplan.md).

Die höhere RenderThread-Zeit liefert eine Hypothese für #215 und eine
Gerätemessung derselben Interaktion. Für Änderungen an Exportqualität,
Cache-Regeln oder Layout fehlt aus dieser Messreihe ein isolierter Befund.

## Cache-Bereinigung im direkten Vergleich

Für alte Editor-Dateien durchläuft `CacheJanitor` nun die Verzeichnisse
einmal vom Inhalt zum Elternordner. Die Dateigröße wird weiterhin für
die Thumbnail-Budgets ermittelt. Bei Editor-Zwischendateien genügt das
Änderungsdatum. Leere Unterordner werden im selben Durchlauf entfernt.

Zwei getrennte lokale Gradle-Läufe mit
`--rerun --tests '*PerformanceBaselineTest.cacheSweep' --max-workers=2`
ergaben auf derselben Maschine die folgenden Zeiten in Millisekunden.
Jeweils 50 von 100 Dateien wurden entfernt. Lauf 0 war das Aufwärmen.

| Version | Läufe 1–5 | Median |
| --- | --- | --- |
| Basis | 33,79 · 35,88 · 35,99 · 34,41 · 32,78 | 34,41 ms |
| Ein Durchlauf | 26,92 · 26,94 · 26,90 · 27,96 · 28,11 | 26,94 ms |

Der Median lag in dieser JVM-Messung rund 22 % niedriger. Gemessen
wurde die Cache-Bereinigung im Testordner. Die daraus ableitbare
Ersparnis für den App-Kaltstart bleibt offen, da der Cache auf einem
Hintergrundthread bereinigt wird.

## Sticker verschieben auf dem Tablet (#321, 17.12.2026)

Im Development-Build von tools/design-ref wurde die App in einen React-Profiler gehüllt. Chrome, Viewport 800 × 1280 dp, gleiches Beispielbild und gleiches grinsendes Emoji. Nach der Auswahl wurde ein Maus-Drag mit 30 Schritten um 90 × 40 dp ausgeführt. Gemessen wurde die Summe von actualDuration aller App-Commits zwischen Drücken und Loslassen und zusätzlich bis 600 ms nach dem Loslassen.

| React Profiler | Basis 26a7199 | Mit Änderung |
| --- | ---: | ---: |
| Commits während der Geste | 43 | 6 |
| Summe Renderzeit während der Geste | 4.683,1 ms | 5,8 ms |
| Commits bis 600 ms nach Ende | 46 | 10 |
| Summe Renderzeit bis 600 ms nach Ende | 4.820,1 ms | 366,9 ms |

Die Geste aktualisiert jetzt die sichtbare Ebene und ihren Rahmen über ein Shared Value. Ein Kotlin-Textlayout kann erst nach dem finalen Commit des Editor-Zustands angefordert werden. Die Canvas-Größe unterscheidet sich wegen #322 zwischen den Builds. Ein einzelner Dev-Browserlauf dient zur Diagnose der React-Arbeit; daraus lässt sich keine Geräte-Bildrate ableiten.

Android-Debug-Build, Tablet_Test, 1600 × 2560 px hochkant, 320 dpi. Vor der Änderung wurden nach gfxinfo reset bei fünf Verschiebeversuchen (je 800 ms) nur drei Frames mit p50 129 ms und p95 200 ms erfasst. Nach der Änderung ergab ein separater 1.500-ms-Drag 53 Frames mit p50 57 ms, p95 81 ms und 29 Jank-Frames (54,72 %). Die Anzahl der Versuche und die Arbeitsfläche unterscheiden sich; diese Werte sind keine direkte FPS-Vergleichsmessung. Auf dem Emulator wurden Verschieben und Abwählen hochkant und quer sowie im Handy-Fenster geprüft. Die Bildrate am echten Tab S7 ist weiter geräteabhängig.
