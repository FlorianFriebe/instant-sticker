---
name: editor-werkzeug
description: Ein Werkzeug oder einen Tab im Sticker-Editor anlegen oder umbauen (Zuschnitt, Text, Freistellen, Trimmen …). Verwenden bei jeder Änderung an den Editor-Tabs.
---

# Editor-Werkzeug bauen

Zuerst `docs/Design-Regeln.md` und den Abschnitt „Editor-Bausteine“ in `AGENTS.md` lesen.

## Bausteine, nichts anderes
- Werkzeugwahl: `ToolDial` oder `SegmentedTabs` (Höhe 36, Icon optional).
- Zahlen: `ScrubRuler`. Bereich, Schritt und Stufen als `*_RULER` in `src/components/EditorScreen/editorOptions.ts`.
- Farben: `ColorPanel` (in `EditorScreen/color/`).
- Icons: Phosphor, außer `CornerIcon` und `RingIcon` aus `ToolIcons.tsx`.
- Höhe mindestens `EditorLayout.toolsHeight`; mehr Inhalt lässt das Sheet wachsen, es scrollt nie.

## Aufbau
- Jedes Werkzeug hat einen Ordner in `src/components/EditorScreen/`: `crop/`, `text/`, `cutout/`, `trim/`, `look/`,
  `color/`, `myStyle/`. Im Wurzelordner liegt nur, was alle teilen (Screen, Canvas, Sheet, `ToolDial`, `editorOptions.ts`).
- Neuer Tab = eigener Ordner mit `<Name>Tools.tsx` (präsentational: Props rein, Callbacks raus), Hooks und `*Math.ts` daneben.
- State in `useEditorSettings.ts` bzw. einem eigenen `use<Name>…`-Hook.
- Rechnen (Geometrie, Umrechnung) in eine reine `*Math.ts` mit Test in `src/__tests__/`.
- Wirkt der Wert auf den fertigen Sticker, muss Kotlin ihn kennen: siehe Skill `neue-native-funktion`
  und den Renderer `render/WebpStickerEngine.kt` (vorher Tests ergänzen).

## Stil
- Farben über `useTheme().colors`, Abstände/Radien/Schrift aus `src/theme.ts`, keine Zahlen inline.
- Haptik nur `haptic('tick')` pro Regler-Schritt und `haptic('snap')` beim Einrasten.
- Hell und Dunkel prüfen.
