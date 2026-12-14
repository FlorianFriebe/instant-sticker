<!-- Hält den Architekturstand und die priorisierten Befunde der ersten Entwicklungswelle fest. -->
# Architektur- und Qualitätsaudit

Geprüfter Stand ist `36cdd04`, der Merge des Stability-Sprints. Der Sprint hat
die Auswahl sichtbarer Pack-Karten (#204), den Zustand beim Fensterwechsel
(#205), unterbrechbare Tab-Übergänge (#206) und den Exportabbruch vor dem
Schreiben ins Pack (#207) bereits behandelt. Details und verbleibende
Gerätefälle stehen im [Testplan](Testplan.md).

## Architektur und Befunde

| Bereich | Befund | Folgeaufgabe |
| --- | --- | --- |
| Einstieg und State | `App.tsx` komponiert die Tabs und den Editor. `src/app/useEditorLauncher.ts` hält Medienquelle und Ziel-Pack im React-State. Die Stabilität beim Resize schützt diesen Zustand während der Sitzung. Nach Process Death fehlen Quelle, Ziel und Bearbeitungsdaten. | #219. Einen privaten, temporären Zustand am vorhandenen Editor-Lebenszyklus sichern und bei Speichern oder Verwerfen entfernen. Dateireferenzen und Aufbewahrung zuerst absichern. |
| Native Bridge | `src/native/waSticker.ts` setzt die fachlichen Wrapper zusammen. `android/app/src/main/java/com/frieb/wasticker/bridge/WaStickerModule.kt` delegiert in Calls-Klassen. Der Signaturtest prüft Namen und Argumentzahl. | Struktur beibehalten. Bei nativen Änderungen ergänzend einen Aufruftest für Fehler und Abbruch auf Anwendungsebene verwenden. |
| Export | `android/app/src/main/java/com/frieb/wasticker/render/WebpStickerEngine.kt` koordiniert Frames und WebP-Ausgabe. `WebpStickerEngineRenderTest` vergleicht Vorschau und Ergebnis und prüft Abbruch beim Lesen, Zuschneiden und Kodieren. | #214 für statische und animierte Laufzeit und Speicher messen. #219 für Abbruch zwischen Export und Index-Commit sowie Schreibfehler erweitern. |
| Persistenz | `android/app/src/main/java/com/frieb/wasticker/packs/StickerPackStore.kt` schreibt den Index atomar und hält eine Kopie. `deletePack` und `StickerPackStickers.kt` verschieben oder löschen Dateien vor erfolgreichem Indexwechsel. `PackTrash.kt` schreibt Metadaten nach den Mediendateien. | #219. Priorität hoch. Ein fehlgeschlagener Schreibvorgang oder Prozessabbruch kann ein gespeichertes Pack ohne Dateien hinterlassen. Lösch- und Papierkorbtransaktion mit Fehlern vor und nach dem Indexwechsel testen. |
| Pack-Gesten | `src/components/PacksTab/usePackDragSelect.ts` und `PackListView.tsx` verwenden stabile IDs und gemessene Kartenflächen. Der CI-Test hält die zweite Karte fest. `TrashPage.tsx` zeigt „Leeren“, wenn Einträge vorliegen. | #213. Schmale und breite Fenster, Scrollen und Papierkorb reproduzieren, anschließend bestätigte Fehler beheben. |
| Bewegung | `src/motion/TabPager.tsx` übernimmt beim Greifen die sichtbare Position. `src/components/ui/BottomSheet.tsx` verwendet beim Ziehen die reine Gestentranslation. Bei erneutem Greifen während der Rückstellfeder kann die Position springen. | #215. Aktuelle Position und Translation beim Übernehmen als Ausgangspunkt verwenden und Geste samt Abbruch prüfen. |

## Messwerte und Prüfgrenzen

- JVM-Tests und Debug-Build lokal grün. Die Gradle-Ergebnisse enthalten 284 Tests ohne Fehler.
- Der Sprint hat für den statischen Export 13,70 und 18,01 ms sowie für die
  Cache-Bereinigung 41,49 und 34,98 ms gemessen. Der Kaltstart-Einzelwert lag bei
  1.097 ms. Buildtyp, Testdaten und Rechner stehen im [Testplan](Testplan.md).
- Historische Werte belegen weder die aktuelle Geräteperformance noch Kosten für animierte Exporte.
  #214 erfasst diese getrennt vom UI-Umbau. #224 baut auf den Layout- und Gestentests aus #213 und #215 auf.
