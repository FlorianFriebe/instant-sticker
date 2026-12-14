# Sprint-Architekturverträge

AGENTS.md, Design-Regeln.md und Entscheidungen.md bleiben verbindlich. Kein Expo prebuild, kein TurboModule-Umbau, keine neuen Frameworks oder Datenformatmigrationen ohne Freigabe. Bestehende Tokens, Hooks, Native Bridge, Motion und Back-Stack wiederverwenden. UI/Doku Deutsch, Code/Kommentare Englisch.

Claude schreibt UI, motion, navigation, tokens, App.tsx und UI-State; Codex schreibt Android, native Bridge, CI, technische Tests und Integrationsdokumentation. Gemeinsame Schnittstellen (types.ts, Bridge, Persistenz, Test-IDs) vor Änderung per Issue/PR vereinbaren. Code-Karte automatisch regenerieren, whatsNew-Notizen beim Merge zusammenführen. Keine gleichzeitigen Änderungen derselben Datei. Refactoring ohne Verhaltensänderung getrennt von Features.

Auswahl über stabile IDs, keine Index-Identität. Kartenpositionen und Touch-Ereignisse müssen im gleichen Koordinatenraum liegen; Scrolloffset genau einmal anwenden. Footer, Leerfläche, Aktionsbuttons sind keine auswählbaren Karten. Geste besitzt eindeutigen Owner; bei Abbruch, Resize und Tabwechsel sauber beenden. Bestehende Auswahl-/Drag-Hooks gezielt konsolidieren statt parallel neu bauen.

Layout aus verfügbarem Fenster und Insets ableiten; fachlicher Zustand unabhängig von Layoutvariante. Entwürfe und Medienreferenzen nur mit geprüftem Lifecycle speichern. Native Aufrufe über bestehende WaStickerBridge, Contract-Test ergänzen; Fehler und Abbruch dürfen keine Teil-Dateien oder verlorenen Packs verursachen. Statische/animierte Packs und WhatsApp-IDs kompatibel halten.

Motion über bestehende Tokens und haptic() abstrahieren. Keine unabhängigen Kurven oder Haptikpfade. Systemvorgaben für reduzierte Bewegung respektieren. Optimierungen messen, nicht aus Emulatoren auf reale 120-Hz-/Akku-Qualität schließen.
