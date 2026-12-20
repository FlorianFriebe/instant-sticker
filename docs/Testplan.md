# Stability Sprint Testplan

Vorhandene Jest/JUnit/Robolectric/Renderer-Tests und PR-Checks wiederverwenden; Emulator-Workflow kostenlos auf Standardrunnern ergänzen. Keine privaten Medien oder Secrets in Logs/Artefakten. Nur synthetische Fixtures.

## Pflichtchecks
Typecheck, Expo lint, Jest mit Coverage, Knip, Code-Karte, Kotlin lint/JVM-Tests und actionlint gemäß bestehender CI. Relevante native Tests auch bei Bridge-Änderungen. Emulator-Smoke und kritische Gesten am integrierten SHA. Tests mit tatsächlichem Ergebnis und Workflow-Link dokumentieren; nicht ausgeführt ist nicht bestanden.

## Gerätefälle
Phone hoch/quer, Tablet hoch/quer, Resize/Rotation, reduzierte Animationen. Zwei oder mehr unterschiedliche Packs; Long Press auf zweites Pack, nach Scrollen, im Raster, auf Papierkorb/Leerfläche; nur korrektes Pack selektiert, außerhalb keine Auswahl. Drag/Pinch/Tab-Swipe dürfen keine konkurrierenden Zustände auslösen. Editor-Rotation, Zurück, Abbruch, Pack-Löschen/Undo, Fehler bei Backup/Restore, Export-Abbruch, Preview-Export-Parität (bestehende Bildtests erweitern). Screenshots und Logcat bei Fehlern. Deterministische Fixtures, tolerante visuelle Vergleiche.

## Performance
Ausgangscommit und Buildtyp, Gerät/Emulator/API, Fixture und Messmethode festhalten. Start/Export/Cache vergleichen; keine absolute 120-Hz-Garantie. Physische Tests für DeX, echte Haptik, Akku, 120 Hz und WhatsApp/Drive bleiben emulatorseitig offen und werden dokumentiert. Release-Kandidat kennzeichnen, keine unbelegten Aussagen.

### SP06 – Ausgangswerte für #195

Basis ist `15e2ca1`. Der Produktionscode blieb unverändert. Die beiden lokalen
Messreihen zeigen die Streuung auf demselben Rechner. Daraus lässt sich weder
ein Engpass noch eine Aussage über Bildraten auf Geräten ableiten.

| Vorgang | Ausgangswert | Wiederholung | Ergebniskontrolle |
|---|---:|---:|---|
| Erster Kaltstart | 1.097 ms | offen | COLD, Status ok, Onboarding sichtbar |
| Statischer Export | 13,70 ms | 18,01 ms | jeweils 16.174 Byte WebP |
| Cache bereinigen | 41,49 ms | 34,98 ms | jeweils 50 von 100 Dateien entfernt |

**Start.** Einzelwert aus dem [SP04-Lauf auf e18f3b7](https://github.com/FlorianFriebe/instant-sticker/actions/runs/49175870252/job/151277170267).
Gegenüber der Basis weicht nur `scripts/sprint-watch.js` ab. Den SP02-Job
auf einem frischen Pixel 5 (API 35, x86_64, SwiftShader, Flugmodus) mit
Release-APK ohne R8 und Debug-Signatur wiederholen. Nach `adb install -g`
misst `.github/emulator.py` mit
`adb shell am start -W -S -n com.frieb.wasticker/.MainActivity`.
Bei `LaunchState: COLD` den Wert `TotalTime` übernehmen. Die anschließende
Prüfung des Onboardings zählt separat. Die Zeit bis zur Bedienbarkeit bleibt offen.

**Export und Cache.** Windows x64, i7-11700K, JBR 21.0.10, Debug-JVM-Test
mit Robolectric 4.16.1, API 35 und nativer Grafik. In `android/` ausführen
(Windows mit `./gradlew.bat`).

```sh
./gradlew :app:testDebugUnitTest --rerun --tests '*PerformanceBaselineTest' --max-workers=3
grep SP06 app/build/test-results/testDebugUnitTest/*PerformanceBaselineTest.xml
```

Je Vorgang Lauf 0 zum Aufwärmen verwerfen. Median der Läufe 1–5 aus
`System.nanoTime()` durch 1.000.000 teilen. Die erste Reihe lief zusammen mit
den Renderer- und Cache-Tests bei parallelem Jest-Lauf, die zweite separat.
Für spätere Vergleiche beide Stände separat unter gleicher Last messen,
Ausgaben prüfen und die Mediane gegenüberstellen. Keine Zeitgrenzen in der CI.

- Export misst `createStaticSticker` vom Lesen des synthetischen 1024×768-PNG
  mit Farbverlauf bis zum WebP im Speicher, ganzes Bild ohne Rundung oder Rand.
  PNG-Erzeugung, Pack-Speicherung und animierter Export sind ausgeschlossen.
- Cache misst den synchronen Aufruf `CacheJanitor.sweep` inklusive Dateizugriffen.
  Vor jedem Lauf entstehen in einem neuen Ordner `stills` 100 Dateien à 1 KiB,
  je zur Hälfte frisch und 48 Stunden alt. Die Vorbereitung liegt außerhalb
  der Messung. Der Test umfasst keine gefüllten Vorschaubildordner.

## Abschluss
### SP10 – Integration und Release-Kandidat (#199)

Am 14.12.2026 waren #191 bis #198 auf `sprint/stability` integriert.
Der [vollständige Prüflauf auf 5d003f7](https://github.com/FlorianFriebe/instant-sticker/actions/runs/49280830126)
bestand Typecheck, Expo Lint, Jest mit Coverage, Knip, Code-Karte, Kotlin-Lint,
JVM-Tests, actionlint sowie Android-Start und Pack-Auswahl nach SP02.
Der manuelle Lauf schließt Kotlin auch bei reinen Doku-Änderungen ein.
Lokal bestanden alle 391 Tests in 83 Jest-Suiten. Expo Lint meldete acht
Warnungen zur Dateilänge. In den Prüfungen und offenen Issues gab es keinen
Hinweis auf einen kritischen Fehler.

Die weiteren Gerätefälle unter SP02 und SP08 sowie die Hardware- und
Diensttests unter „Performance“ bleiben offen. Der Stand ist ein Release-Kandidat.
Nach dem Merge von #199 öffnet der Orchestrator den Entwurf für `main`.
Der Betreiber prüft und mergt ihn persönlich. Erst dann veröffentlicht
`release-apk.yml` nach grünen Checks und geprüfter APK-Signatur.
Die Signierung mit dem Release-Schlüssel wurde im Sprint nicht getestet.

### SP02 – automatisierter Nachweis
Im [PR-Checks-Protokoll](https://github.com/FlorianFriebe/instant-sticker/actions/workflows/pr-checks.yml?query=branch%3Acodex%2Fsp02-191) zählt nur ein grüner Job „Android startup and pack gestures“ am geprüften Commit. Er installiert eine lokal mit dem Debug-Schlüssel signierte Release-APK ohne R8 auf einem frischen Pixel-5-Emulator (API 35, x86_64, Hochformat). Er prüft Prozess, aktive MainActivity, sichtbares Onboarding und Navigation. Danach legt er Alpha und Beta an, hält die zweite sichtbare Karte gedrückt, prüft beide Auswahlzustände und beendet die Auswahl. Fehlerartefakte bleiben sieben Tage verfügbar.

Offen für weitere Gerätetests sind Querformat, Tablet, Resize, Rotation, reduzierte Animationen, Scrollen, Raster, Papierkorb und Leerfläche, konkurrierende Gesten, Editor und Zurück, Löschen/Undo, Backup-/Restore-Fehler, Export-Abbruch und Bildvergleich. Diese Fälle sind durch den Starttest nicht belegt. Hardware- und Dienstgrenzen stehen unter „Performance“.

## SP08 – Vorschau und Export

Im Ordner `android` mit `./gradlew :app:testDebugUnitTest --tests 'com.frieb.wasticker.render.WebpStickerEngineRenderTest'` wiederholen (Robolectric, API 35, native Grafik).

- Ein zweifarbiges PNG wird versetzt zugeschnitten und abgerundet. Der Test vergleicht die PNG-Vorschau mit dem dekodierten 512×512-WebP auf einem 16-Pixel-Raster. Er toleriert 4 Alphastufen und auf deckenden Flächen 20 Stufen je Farbkanal. Am Farbübergang prüft er nur Alpha.
- Ein GIF mit zwei Bildern à 100 ms wird nach dem ersten Fortschrittsschritt beim Lesen, Zuschneiden und Kodieren jeweils abgebrochen. Dateinamen und Größen unter `filesDir` müssen unverändert bleiben. Danach muss sich das GIF erneut mit zwei Bildern kodieren lassen.

Die Abbruchprüfung endet vor dem Schreiben ins Pack. Sie simuliert weder Prozessabbruch noch Speicherfehler beim Schreiben. Die animierte Vorschau nutzt höchstens 24 Bilder mit 280×280 Pixeln und vereinheitlicht die Bilddauer. Für Video-Decoder, zeitliche Übereinstimmung und Abbruch über die Benachrichtigung bleiben Gerätetests offen.

## Pack-Gesten und Papierkorb (#213)

Der lokale Test verwendet das Android-Testprofil `Sticker_Test` mit API 34
und eine x86_64-Release-APK. In der Pack-Übersicht hat langes Halten im
Listen- und Rastermodus jeweils nur das zweite Testpack ausgewählt.
Nach dem Verschieben des synthetischen Testpacks Beta in den Papierkorb
hat langes Halten auf dem Papierkorb keine Karte ausgewählt. Ein Tipp
öffnete die Seite mit „Leeren“.

Für eine Wiederholung zwei sichtbare Testpacks anlegen und die Übersicht
öffnen. `ANDROID_SERIAL` auf das Testprofil setzen und mit ADB im Pfad
`python .github/pack_layout_regression.py Alpha Beta --grid` ausführen.
`--grid` setzt den Listenmodus beim Start voraus. Für `--trash` muss
zusätzlich der Papierkorb mit mindestens einem Testeintrag sichtbar sein.
Das Skript prüft, ob „Leeren“ bereitsteht. Die Jest-Prüfung testet den
Aufruf und den Wechsel in den Leerzustand ohne echte Dateien.

Die Tests für Hit-Testing decken Scrolloffset, Ränder, Aktionsflächen
und den Abbruch bei Größenänderung ab. Auf `Tablet_Test` mit API 34 und
2560 × 1600 px bei 320 dpi bestanden die Auswahl des zweiten Testpacks
und die Papierkorb-Prüfung in beiden Orientierungen (Rotation 0 und 1).
Die schwebende Navigation kann die Mitte der Zeile überlagern. Im Test
den sichtbaren linken Bereich antippen oder die Zeile hochscrollen.
Auf einem schmalen Handy bleibt Hochformat die festgelegte Ausrichtung.

## Laufende Bearbeitung wiederherstellen (#219)

Eine laufende Bearbeitung sichert die App in einem privaten Ordner ohne
Android-Backup. Die App hält einen einzelnen temporären Stand und kopiert
die dafür benötigten Medien. So kann sie auch eine Quelle mit vorübergehendem
Zugriff nach dem Prozessende öffnen. Rückgängig-Verlauf, Tastatur und offene
Vorschau beginnen beim Fortsetzen neu.

1. Im Android-Testprofil ein synthetisches Bild öffnen, zuschneiden, Text
   hinzufügen und im Vorschaufenster ein Ziel-Pack auswählen.
2. Zum Launcher gehen, den Hintergrundprozess mit
   `adb shell am kill com.frieb.wasticker` beenden und die App erneut öffnen.
   Eine neue Prozess-ID prüfen. Zuschnitt, Text und Ziel-Pack müssen erhalten sein.
3. Den Sticker speichern und die App neu starten. Die fertige Datei muss im
   Pack liegen, die Bearbeitung soll abgeschlossen sein. Den Test mit
   „Bearbeitung verlassen?“ und bewusstem Verwerfen wiederholen.
4. Mit einer Quelle aus dem System-Picker wiederholen. Auf einem Testgerät
   zusätzlich fehlende Kopien und zu wenig freien Speicher prüfen.

Der Textablauf lässt sich auf einem dafür eingerichteten Handy-Emulator
mit der Release-Test-APK über `python .github/editor_recovery.py` wiederholen.
Das Skript legt ein eigenes Testpack an. Den Editorstand sichert die App
in kurzen Abständen und beim Wechsel in den Hintergrund. Bei einem
abrupten Ende ist der letzte vollständig geschriebene Stand verfügbar.

## Gerätetest zu #390 am 20.12.2026

Samsung Galaxy S25 Ultra, Instant Sticker 2.1.261, WhatsApp 2.26.49.97.
Das Display unterstützt 120 Hz. Die aktive Frequenz wurde während der
Messung nicht festgeschrieben. ADB-Eingaben, jeweils eigener Messabschnitt
mit Androids „dumpsys gfxinfo“ und zurückgesetzten Zählern.

| Ablauf | Frames | Davon ruckelig | 95. Perzentil |
| --- | ---: | ---: | ---: |
| Dreimal zwischen Erstellen und Packs hin und zurück wischen | 525 | 8 (1,52 %) | 10 ms |
| „Packs sortieren“ dreimal öffnen und mit Zurück schließen | 292 | 9 (3,08 %) | 8 ms |

Der Kaltstart mit über 2.000 Medien ergab einmal 147 ms laut „am start -S -W“
(TotalTime). Das misst weder das vollständige Laden der Galerie noch ein
mögliches Aufblitzen. Die Tipps erkannten Samsung. Die Schaltflächen für
Seitentaste und Routinen öffneten wie beschriftet die Android-Startseite
der Einstellungen. Zurück führte jeweils wieder zur App.

Separater Emulator-Test mit 2560 × 1600 Pixeln auf Basis von cbe50a8.
Bei offenen Einstellungen die Systemschrift von 100 auf 130 Prozent ändern.
Vor der Änderung erschien wieder „Erstellen“. Mit fontScale im Manifest
blieben die Einstellungen offen. Danach die Schriftgröße zurücksetzen.

Offen bleiben insbesondere die Prüfung mit echten Fingern, Haptik, TalkBack,
Fensterwechsel, Rotation beim Laden, Medienexport und echte Samsung-Screenshots mit gerundeten Ecken.

## WhatsApp-Test zu #365 am 20.12.2026

Auf demselben Samsung das synthetische Pack „Tonprobe 365“ als Pack-Datei
importiert. Es enthält drei statische WebP-Sticker, davon einer mit sechs
Sekunden Ogg Opus und zwei ohne Ton. WhatsApp zeigte genau beim ersten
Sticker „with sound“. Nach dem Hinzufügen meldete Instant Sticker
„In WhatsApp aktuell“.

Anschließend genau den Sticker mit Ton an den eigenen WhatsApp-Chat
gesendet. Nach Antippen des Tonsymbols wechselte die Beschriftung von
„Sticker-Ton aus“ zu „Sticker-Ton an“. Android meldete für WhatsApp eine
aktive, ungedämpfte Audiospur mit 48 kHz und nach rund sechs Sekunden
eine Wiederholung. Danach den Ton wieder ausgeschaltet. Der Tester bestätigte,
dass der Sechs-Sekunden-Ton auf dem Samsung hörbar war. Die Tonspur war
synthetisch erzeugt. Mikrofonaufnahme, Zehn-Sekunden-Fall und animierte
Sticker bleiben offen.
