<!-- Hält Integrationsstand, technische Entscheidungen und offene Prüfungen der dritten Entwicklungswelle fest. -->
# Development Wave 03

Ausgangspunkt ist `4334085` auf `main`. Die Teilumsetzungen aus #229, #233, #236 und #237–#245 sind dort integriert.

| Issue | In dieser Welle | Offen |
| --- | --- | --- |
| #219 | Projekt vor dem Pack-Index sichern. Bei einem fehlgeschlagenen Indexwechsel bleiben alte Dateien erhalten. Geteilte Dateien eines abgebrochenen Stapels und misslungene Galerieeinträge werden bereinigt. | Voller Datenträger auf einem Gerät und Prozessabbruch am aktuellen Build. Drive-Datei und Drive-Index können weiterhin getrennt fehlschlagen. |
| #216 | Der Editor übergibt das Projekt beim Speichern an dieselbe native Operation wie den fertigen Sticker. | Editierbare Projekte über Drive, Medien auf den getrimmten Ausschnitt begrenzen, weitere Ebenenfunktionen und projektübergreifende Historie. Ein eigener Ebenen-Tab braucht visuelle Freigabe. |
| #220 | Doppelte Archiv-Einträge und unvollständige oder falsch zugeordnete Projektdateien werden erkannt. Vor „Ersetzen“ wird das in der Vorschau gezeigte Ziel erneut geprüft. Export schreibt zuerst eine vollständige ZIP in den App-Cache. | Roundtrip auf zwei Geräten mit echter Dokumentauswahl und unabhängigen App-Daten. Prozessabbruch während der Übertragung an einen Dokumentanbieter. |
| #217 | Bestehendes Element-Menü um Regler für Position, Maße und Winkel ergänzt. Die Kette begrenzt die Größenänderung auf proportionale Skalierung. Die Regler unterstützen die Bedienung über Androids Bedienungshilfen. | Lupe, Kantenverfeinerung und Grenzfälle der Freistellung auf Geräten prüfen. |
| #218 | Kopieren und Verschieben übernehmen ein unabhängiges editierbares Projekt. | Duplikaterkennung in der Bibliothek, Drag-and-Drop aus der Bibliothek und Mehrgeräte-Sync. |
| #221 | Die GIF-Vorschau verwendet die Dauer jedes gezeigten Bildes und behält die Zuordnung bei Umkehr und Hin-und-her bei. Die Bildleiste meldet den gewählten Frame für Bedienungshilfen. | Einzelne Dauern frei setzen, Frames als eigene Einträge duplizieren, genaue Übereinstimmung bei langen und stark komprimierten Animationen. |
| #215 | Die Bildleiste berücksichtigt reduzierte Bewegung. Bestehende Gesten und Bewegungsbausteine geprüft. | Erneutes Greifen mit Frame-Nachweis und Haptik auf echten Geräten. Die direkten Textebenen-Gesten laufen weiterhin über den React-Native-Responder. |
| #222 | Vorhandene Integrationen gegen Systemintegration-Doku geprüft. Fehlerhafte Galerie-Exporte räumen ihren Medien-Eintrag auf. | Import per Drag-and-Drop aus Samsung-Galerie und Google Fotos auf einem Tablet. Für den Export per Ziehen ist ein eigener Griff im Teilen-Bereich ein Entwurf, damit langes Drücken im Raster weiterhin zur Auswahl führt. |
| #223 | Bestehende WebP-, PNG- und GIF-Dateiexporte für Einzelauswahl bestätigt. Die Teilen-Hinweise benennen das Dateiformat und den separaten WhatsApp-Pack-Import. Ein neues Teilen löscht die Dateien eines vorherigen Aufrufs nicht. | Qualitätsregler und Messenger-Tests mit installierten Ziel-Apps. Telegram-Pack-Import verwendet Standbilder, da der öffentliche Sticker-Import kein animiertes WebP annimmt. [Telegram-Importformate](https://core.telegram.org/import-stickers) |
| #224 | Auswahlzustand und Statusmeldung in der Frame-Leiste. Präzisionsregler im vorhandenen Element-Menü. | TalkBack-Fokus nach „Zum Pack“, zusätzliche Fenstergrößen bei großer Schrift sowie physische Tablet- und Handytests. |

Die zehn Issues decken unterschiedliche Restarbeiten ab. Überschneidungen bei Speicherfehlern, Layoutprüfung und Geräte-Sync sind Querverweise.

## Technische Entscheidungen

- Pack-Dateien bleiben bis zum Indexwechsel erhalten. Ein gleichnamiger Sticker mit anderen Bytes bekommt einen eigenen Dateinamen. Damit kann eine ältere Projektdatei keinem neuen Sticker mit gleichem Archivnamen zugeordnet werden. Die Drive-Fingerprints hängen von Inhalt und Reihenfolge ab.
- Projektkopien werden vor der Veröffentlichung des zugehörigen Sticker-Eintrags angelegt. Schlägt die Veröffentlichung fehl, werden die neuen Dateien entfernt. Die bestehende Obergrenze von 80 MiB für Projektmedien gilt weiter.
- Android kann bei Speichermangel die aktuelle Arbeitsdatei aus dem Cache entfernen. Beim erneuten Speichern können Renderer und Projektspeicher auf die private Wiederherstellungskopie derselben Sitzung zurückgreifen.
- Die ZIP-Versionen 1 bis 3 bleiben lesbar. Ein bereits in der Vorschau gewähltes Ziel darf zwischen Vorschau und Wiederherstellung weder geändert noch durch ein anderes Pack ersetzt worden sein.
- Erst die fertige ZIP wird an den Dokumentanbieter übertragen. Bei einem Schreibfehler wird der neu angelegte Export entfernt, sofern der Anbieter das Löschen zulässt. Während der Übertragung kann die App weitere Pack-Änderungen annehmen.
- Position und Maße beziehen sich auf den Zuschnitt. Die Werkzeuge nutzen das vorhandene Element-Menü und die vorhandenen Regler mit Einzelschritten für Touch und Bedienungshilfen.
- Lange GIFs werden für die Vorschau wie bisher auf eine begrenzte Anzahl Bilder reduziert. Die Dauer dieser Vorschaubilder folgt der exportierten Reihenfolge und der eingestellten Geschwindigkeit.
- Geteilte Dateien liegen in getrennten Cache-Ordnern. Die bestehende Bereinigung alter Cache-Dateien übernimmt das Aufräumen abgeschlossener Freigaben.

## Prüfstand

- Jest prüft unter anderem die gewählte GIF-Frame-Kachel und die Einzelschritte der Präzisionsregler mit Bedienungshilfen.
- Kotlin-Tests simulieren einen fehlgeschlagenen Indexwechsel, prüfen unabhängige Projektkopien und lesen ältere ZIP-Formate sowie fehlerhafte Archive.
- Android-Tests schreiben PNG, WebP und GIF aus einem synthetischen Sticker und prüfen die Bereinigung eines fehlerhaften Stapels.
- Die GitHub-Prüfungen im Integrations-PR enthalten ein Android-Release-APK für x86_64, Start und Pack-Gesten im Emulator sowie Workflow-Lint.
