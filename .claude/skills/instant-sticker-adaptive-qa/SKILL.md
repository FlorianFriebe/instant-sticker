---
name: instant-sticker-adaptive-qa
description: Bei Änderungen an Layout, Editor, Panels, Pack-Raster, Safe Areas, Rotation, Tablet, Splitscreen, Schriftgröße, visuellen Regressionen oder Barrierefreiheit verwenden.
---

# Adaptive UI-Abnahme

- Aktuellen Ist-Stand aus dem Code aufnehmen (`tools/design-ref/README.md`) und den passenden Soll-Stand in `docs/design/soll/` sowie `docs/Design-Regeln.md` prüfen. Bestehende Navigation, Marke, Tokens, Werkzeugraster und Layout-Entscheidungen erhalten; keine ungefragte Neugestaltung.
- Fenstergröße, Insets und verfügbare Fläche statt Gerätebezeichnung verwenden. Relevante Varianten: schmales Handy, breites Fenster hochkant, breites Fenster quer, Resize/Splitscreen; die geltende Orientierungspolitik respektieren.
- Teste Hell/Dunkel, leere und lange Listen, lange Packnamen/Emoji, große Systemschrift, Safe Areas, sichtbare und erreichbare Buttons. TalkBack-Beschriftungen, Fokus, verständliche Zustände und alternative Bedienung für wesentliche Gesten prüfen, ohne unangekündigte Layoutänderungen.
- Bei Packs nach Scrollen und Resize zweites Pack halten, Ziehen auf eine weitere Karte, Mülleimer und Leerraum; Auswahl muss ausschließlich gültige sichtbare Ziele berücksichtigen. Nach Abbruch, Zurück und Orientierungwechsel wird kein falscher fachlicher Zustand festgeschrieben.
- Bei Editor-Änderung ToolGrid-Höhen, Mediengeometrie, Werkzeugwechsel, Abbruch und Wiederherstellung prüfen. Vergleich mit demselben synthetischen Medium, Fenster und Modus durchführen.
- Nutze `break-ui` und `feinschliff-pruefen` gezielt; `agent-device`/bestehende ADB- oder Instrumentationstests, falls verfügbar. Dokumentiere Ist/Soll, Prüffälle, Build/Commit und Abweichungen. Ein Web-Design-Referenzbild beweist keine native Touch- oder TalkBack-Funktion.
