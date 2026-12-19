---
name: instant-sticker-media-safety
description: Bei Änderungen an Bild-, GIF-, Video-, Audio-, WebP-Verarbeitung, Preview-Export-Parität, Speicher, Capture, Pack-Speicherung, Sync, nativer Bridge oder Export-Abbruch in Instant Sticker verwenden.
---

# Medienpipeline und robuste Zustände

1. Lies die relevanten Projektregeln, `docs/Entscheidungen.md`, `docs/Testplan.md` und das betreffende Bridge-/Renderer-/Pack-Modul. Unterscheide Preview, Export, Commit ins Pack und externe Freigabe. Erhalte bestehende WhatsApp-/Telegram-/Drive- und Android-Verträge; keine neue Bibliothek ohne nachgewiesenen Bedarf.
2. Vor Medienrenderer-Änderungen reproduzierbare synthetische Fixtures und bestehende Robolectric-/Pixeltests nutzen. Prüfe sofern betroffen 512×512-WebP, Alpha, Zuschnitt, Rand, Kontur, Frame-Reihenfolge/Dauer, Rotation, Audio und Vorschau-Export-Parität; prüfe tatsächliche Ausgabedatei statt nur Rückgabewert.
3. Finde Besitzer und Lebensdauer von Bitmaps, Decodern, Handles, Streams und Jobs. Beschränke parallel gehaltene große Frames; Ressourcen auch bei Exception/Abbruch freigeben. Native Blockierung anhand Thread und Aufrufer belegen. Keine privaten Medien in Tests, Logs oder Uploads.
4. Prüfe Storno, Prozess-/Lifecycle-Wechsel, Schreibfehler und Speichergrenzen entlang der tatsächlichen Persistenzgrenze. Ein abgebrochener oder fehlgeschlagener Export darf weder einen halbfertigen Pack-Eintrag noch verwaiste temporäre Dateien hinterlassen; vorhandene gültige Daten bleiben unberührt. Race-/Retry-Semantik und genau einmal gemeldete Ergebnisse beachten.
5. Für neue native Funktionen `neue-native-funktion` und Bridge-Contract-Tests laden; bei Coroutine-/Thread-Fragen `kotlin-concurrency-and-flow`, bei ANR-Verdacht `anr-audit-and-fix`, bei Intents/URI/Berechtigungen passende Android-Security-Skills.
6. Relevante JVM-/Robolectric- und JS-Tests ausführen; bei Performance dieselben Fixtures und Buildtypen vor/nach Änderung vergleichen. Physische Decoder-/WhatsApp-/Drive-Tests, die nicht verfügbar sind, ausdrücklich offen lassen.
