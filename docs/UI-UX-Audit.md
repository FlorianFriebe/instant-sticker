<!-- Dokumentiert die Layout- und Interaktionsprüfung der ersten Entwicklungswelle. -->
# UI- und UX-Audit

Geprüft wurde der Stand des integrierten Stability-Sprints mit einer
lokal signierten Release-Test-APK. Die Testprofile laufen unter Android
API 34. Die verwendeten Sticker und zusätzlich angelegten Packs waren
synthetisch. Die Prüfschritte für Auswahl und Papierkorb stehen im
[Testplan](Testplan.md).

| Ansicht | Geprüft | Beobachtung |
| --- | --- | --- |
| Handy, hochkant, 1080 × 2400 px bei 420 dpi | Erstellen, Pack-Auswahl, Texteditor, Vorschau, Speicherung ohne WhatsApp, Papierkorb | Text, Pack-Wahl und Speichern waren erreichbar. Nur das zweite Testpack wurde in Liste und Raster gewählt. Der Papierkorb öffnete per Tipp und bot „Leeren“. |
| Handy, dunkel, Systemschrift 1,3 | Startseite ohne Galerieeinträge | Kopf, Filter in horizontaler Leiste und Tab-Navigation waren sichtbar. „Favoriten“ ist bei diesem Platzbedarf erst nach Wischen erreichbar. |
| Schmale virtuelle Anzeige, dunkel, Systemschrift 1,3 | Pack mit 32 Zeichen ohne Leerzeichen auf Tablet-Testprofil | Die Karte blieb in der Übersicht erreichbar. Das Pack ließ sich öffnen und „Pack bearbeiten“ stand bereit. Der vollständige Name war über die Beschriftung der Karte verfügbar. |
| Tablet, quer, 2560 × 1600 px bei 320 dpi | Pack-Auswahl, Papierkorb, Texteditor mit Seitenleiste | Das zweite Testpack wurde gewählt. Der Papierkorb bot „Leeren“. Arbeitsfläche, Seitenleiste und „Weiter“ waren gleichzeitig sichtbar. |
| Tablet, hochkant | Pack-Auswahl, Papierkorb, Wechsel vom Seiten- zum unteren Werkzeugbereich | Das zweite Testpack wurde gewählt. Der Papierkorb bot „Leeren“. Der Text `WAVE01-TABLET` und seine Platzierung blieben beim Wechsel erhalten. „Weiter“ blieb erreichbar. |

Beim schmalen Handy ist das Hochformat Teil der bestehenden
Ausrichtungsregel. Ein kleineres Fenster auf einem drehbaren Tablet
prüft zusätzlich den Wechsel zwischen Layouts in derselben Sitzung.

## Befunde

| Priorität | Beobachtung und nächste Prüfung |
| --- | --- |
| Hoch · in Welle 02 korrigiert | In der hellen Vorschau standen weiße Statussymbole auf Hellgrau. Die Vorschau verwendet jetzt unter den Symbolen denselben dunklen Hintergrund wie die Statusleiste des Editors. |
| Hoch · in Welle 02 korrigiert | In einem kurzen geteilten Fenster überdeckte der Sticker die Vorschauüberschrift und reichte hinter die Exportleiste. Die Bildfläche passt sich jetzt der gemessenen Höhe an. |
| Mittel | Der primäre Editor-Knopf heißt auf dem Handy „Fertig“ und auf dem Tablet „Weiter“. Beide öffnen die Vorschau. Die Doku spricht von „Weiter“. Beschriftung mit `EditorTopBar`, `SheetActions` und `SidePanel` abgleichen, bevor sich der Bedienablauf ändert. |
| Mittel | Der Accessibility-Baum enthielt nach „Zum Pack“ zeitweise die Überschrift „Packs“ hinter der Detailansicht zusätzlich zum Tab. Mit TalkBack prüfen, ob der Fokus nach dem Übergang ausschließlich im sichtbaren Bereich und in der Navigation bleibt. |
| Mittel | Auf dem Handy reicht die letzte Werkzeugreihe im Texteditor bis an die Unterkante. Die Wörter blieben lesbar. Die Unterkante der Knöpfe war im Screenshot abgeschnitten. Mit großer Schrift und schmalem geteiltem Fenster prüfen. Die feste Werkzeughöhe gehört zur Designvorgabe. |
| Mittel | Im Tablet-Raster kann die schwebende Navigation die Mitte der Papierkorbzeile überdecken. Links blieb der Eintrag antippbar. Die verbleibende Fläche bei großer Schrift und kurzen Fenstern prüfen. |

Ein Jest-Test sichert den Übergang zwischen Handylayout und breitem
Werkzeugbereich bei 600 dp sowie den Wechsel in die Seitenleiste ab
840 dp im Querformat ab.

Ein zusätzlicher Test mit dem Motion-Build aus #230 verwendet auf dem
Tablet eine virtuelle Anzeige von 1000 × 1500 px. Der Editor nahm das
schmale Layout an. Nach dem Zurücksetzen der Größe blieb der lange
Testtext im Editor erhalten. Das prüft einen Größenwechsel während der
Sitzung.

Die Screenshots der geprüften Ist-Zustände liegen lokal in den
Verzeichnissen `instant-sticker-wave01-phone/screens` und
`instant-sticker-wave01-tablet` unter `%TEMP%`. Für Layoutvorschläge
gelten die Freigaberegeln aus [Design-Regeln.md](Design-Regeln.md).
Vorher/Nachher-Nachweise sind bei einem Umsetzungsvorschlag am gleichen
Profil, Fenster, Inhalt und Theme aufzunehmen.

Für den Statusleistenkontrast wurde dieselbe Textbearbeitung auf dem
Handy-Emulator (Android 14, 1080 × 2400 px, helles Theme) vor und nach
Installation der korrigierten Test-APK geöffnet. Der berechnete Kontrast
für weiße Symbole stieg am gemessenen Hintergrund von rund 1,2:1 auf
18,4:1. Die Bildpaare `preview-before.png` und `preview-after.png` liegen
lokal unter `%TEMP%/wave02-visual`.

Im geteilten Bildschirm unter Android 14 lief die Vorschau in der
unteren Hälfte mit 411 × 428 dp. Nach der Korrektur waren im selben
Fenster die Überschrift, der vollständige Teststicker und die
Speicheraktion gleichzeitig sichtbar. Der obere Abstand folgt den
Systemleisten des jeweiligen Fensters. Bei knapper Höhe entfallen die
Angaben zu Format und Dateigröße unter dem Bild. Die Vergleichsbilder
`preview-split.png` und `preview-split-after.png` liegen lokal unter
`%TEMP%/wave02-visual`.

## Offene Prüfungen

- Weitere Fenstergrößen im geteilten Bildschirm und Resize während einer aktiven Geste.
- Dunkelmodus und große Schrift im Editor und in der Vorschau auf allen Layouts.
- Sehr große Pack-Listen, animierte Sticker und Text mit Emoji.
- TalkBack, physische Haptik und reduzierte Bewegung auf einem echten Gerät.
