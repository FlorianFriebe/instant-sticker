---
name: feinschliff-pruefen
description: UI-Änderungen vor dem PR anhand der Projektregeln prüfen.
---

# feinschliff-pruefen

1. Prüfe den Diff gegen Issue, Soll-Bilder und docs/Design-Regeln.md. Alle Texte Deutsch, Design-Tokens und gemeinsame Editor-Bausteine.
2. Rendere Ist und Änderung auf demselben Gerät. Prüfe Raster, gleiche Höhen, Abstände und vollständig erreichbare Bedienelemente.
3. Prüfe hell/dunkel, Handy, Tablet hoch/quer, große Schrift, lange Texte und leere Zustände.
4. Teste Bewegungen, Gestenabbruch, Haptik nach Tabelle, Rückgängig und Zurück. Nutze review-animations und break-ui für betroffene Teile.
5. Führe Typecheck, Lint, Tests und gegebenenfalls native Tests aus. Beschreibe überprüfte Zustände und verbleibende gerätespezifische Prüfungen im PR.
