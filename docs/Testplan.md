# Stability Sprint Testplan

Vorhandene Jest/JUnit/Robolectric/Renderer-Tests und PR-Checks wiederverwenden; Emulator-Workflow kostenlos auf Standardrunnern ergänzen. Keine privaten Medien oder Secrets in Logs/Artefakten. Nur synthetische Fixtures.

## Pflichtchecks
Typecheck, Expo lint, Jest mit Coverage, Knip, Code-Karte, Kotlin lint/JVM-Tests und actionlint gemäß bestehender CI. Relevante native Tests auch bei Bridge-Änderungen. Emulator-Smoke und kritische Gesten am integrierten SHA. Tests mit tatsächlichem Ergebnis und Workflow-Link dokumentieren; nicht ausgeführt ist nicht bestanden.

## Gerätefälle
Phone hoch/quer, Tablet hoch/quer, Resize/Rotation, reduzierte Animationen. Zwei oder mehr unterschiedliche Packs; Long Press auf zweites Pack, nach Scrollen, im Raster, auf Papierkorb/Leerfläche; nur korrektes Pack selektiert, außerhalb keine Auswahl. Drag/Pinch/Tab-Swipe dürfen keine konkurrierenden Zustände auslösen. Editor-Rotation, Zurück, Abbruch, Pack-Löschen/Undo, Fehler bei Backup/Restore, Export-Abbruch, Preview-Export-Parität (bestehende Bildtests erweitern). Screenshots und Logcat bei Fehlern. Deterministische Fixtures, tolerante visuelle Vergleiche.

## Performance
Ausgangscommit und Buildtyp, Gerät/Emulator/API, Fixture und Messmethode festhalten. Start/Export/Cache vergleichen; keine absolute 120-Hz-Garantie. Physische Tests für DeX, echte Haptik, Akku, 120 Hz und WhatsApp/Drive bleiben emulatorseitig offen und werden dokumentiert. Release-Kandidat kennzeichnen, keine unbelegten Aussagen.

## Abschluss
#199 prüft alle erforderlichen Gates, kritische Fehler, dokumentierte Restrisiken und signierten Release-Pfad. Keine neuen Features während des Sprints. Main nur nach Freigabe und geprüfter Basis.
