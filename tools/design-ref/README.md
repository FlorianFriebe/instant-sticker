# Design-Referenz: die echte App im Browser

Mit diesem Werkzeug fängt **jede Design-Runde** an. Es rendert die echte App aus dem Code
(react-native-web) mit Beispiel-Packs und Beispiel-Galerie, klickt per Playwright durch und
speichert Screenshots. Diese Screenshots sind der **Ist-Stand**, auf dem neue Varianten aufbauen.
So startet jede Entscheidung vom letzten Stand der App und nicht von alten Entwürfen.

## Ablauf einer Design-Runde

1. **Ist rendern** (main): `tools/design-ref/build.sh /tmp/ist`, dann `cd /tmp/ist && python3 -m http.server 8098`
   und `PORT=8098 OUT=/tmp/shots/ist DPR=2 node tools/design-ref/shoot.js tools/design-ref/flows/<runde>.json`.
2. **Schon Gebautes rendern** (Variante A, falls ein PR/Branch existiert): denselben Flow auf dem Branch
   (`build.sh /tmp/a`, anderer Port).
3. **Varianten B, C, D** auf genau diesen Screenshots zeichnen: der Screenshot ist der Hintergrund,
   nur der neue Teil wird gezeichnet, mit den Werten aus `src/theme.ts` / `src/tokens/colors.ts`
   (EditorButton 34 hoch, Rundung 10, `ToolRow` mit 56er Wort-Spalte …).
4. Alles auf eine **bearbeitbare Design-Seite** (Artifact-Typ „Design“, ein Board je Bildschirm,
   Reihe = Ist · A · B · C · D) plus eine **Handy-Ansicht** zum Durchwischen.
5. Nach jedem sichtbaren UI-PR die Design-Grundlage (Seite „Instant-Sticker Design-Grundlage“) neu rendern.

## Dateien

| Datei | Zweck |
| --- | --- |
| `entry.ts`, `Root.tsx` | Einstieg für den Web-Build; `?showcase=1` zeigt alle Bausteine einzeln |
| `mocks.ts` | Ersatz für die Native-Module (WaStickerModule, DriveSync, CrashLog, PackBackup) mit Beispieldaten |
| `fontScale.ts` | `?font=1.3`: Schrift wächst wie bei großer Systemschrift, mit derselben Obergrenze wie in der App |
| `Showcase.tsx` | Jeder UI-Baustein (Button, ScrubRuler, ColorPanel, Chips, Toast …) auf einer Seite |
| `build.sh` | Web-Build ohne `package.json` dauerhaft zu ändern (setzt `main` nur während des Builds um) |
| `shoot.js` | Läuft einen Flow (JSON) ab und speichert Screenshots |
| `flows/*.json` | Klickwege: `alle-screens.json` (Design-Grundlage), `welle05.json` |
| `mock/` | Beispielbilder für Packs, Galerie und Frames |

## Flow-Schritte

`{"click": "Text"}` (sichtbarer Text), `{"label": "Barrierefreiheits-Name"}`, `{"xy": [x, y]}`,
`{"long": [x, y]}`, `{"wheel": px}` (scrollen), `{"drag": [x1, y1, x2, y2]}`, `{"type": "Text"}`, `{"wait": ms}`, `{"shot": "name"}`,
`{"dump": 1}` (gibt alle Accessibility-Namen aus). `"after"` = Wartezeit danach (Standard 700 ms).
Flow-Optionen: `"q"` (URL-Parameter für die Mocks), `"vp"` (Viewport, Standard 390×795 dp = Floris Handy).

URL-Parameter der Mocks: `empty=1`, `nogallery=1`, `access=partial` (nur einzelne Fotos freigegeben), `inbox=1`, `font=1.3` (große Systemschrift), `states=1` (alle WhatsApp-Zustände eines Packs), `magnet=0`, `farbe=pink|navy|forest|graphite` (Farbe der App), `theme=dark`, `onboarding=1`, `drive=1`,
`update=1`, `photo=duo|coffee` (echtes Foto, Freistellen funktioniert samt Pinsel; dazu `segment=<ms>`,
`refine=<ms>` für die Rechenzeit und `nosubject=1`), `slow=<ms>` (Speichern dauert so lange), `loop=1` (Durchlauf gefunden).

## Stolpersteine

- Untere Leiste per Koordinaten tippen (`{"xy": [277, 753]}` = Packs am Handy): `click: "Packs"` trifft den
  Kopf-Titel und verschiebt den Pager.
- `getAppVersion` muss die echte Version liefern, sonst erscheint der Update-Hinweis.
- Neue Native-Funktion, die ein Screen braucht: in `mocks.ts` ergänzen (unbekannte geben `null`).
- Der Ordner ist von Typecheck und Lint ausgenommen (`tsconfig.json`, `eslint.config.js`): er gehört nicht zur App.
- Was im Browser anders ist als am Gerät (System-Dialoge, Haptik, Kamera, echtes Video) zeigt der Build nicht.
