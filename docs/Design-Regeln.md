# Design-Regeln

Verbindliche Regeln für alles, was man in Instant Sticker sieht, spürt und anfasst.
Jede UI-Änderung (auch von KI-Agenten) hält sich daran und benutzt die hier genannten
Bausteine, statt eigene zu bauen. Fehlt etwas, wird der Baustein erweitert und diese Seite ergänzt.

## 1 · Farben, Abstände, Schrift

- Alle Werte kommen aus `src/theme.ts`. Farben über `useTheme().colors` (Hell und Dunkel),
  Abstände `Space`, Radien `Radii`, Schrift `Fonts` + `FontSize`.
- Marke: Orange `#FF6117`, Anthrazit `#252525`, Hellgrau `#EAEAEA`. Keine Verläufe.
- **Farbe wählbar:** Orange (Standard), Pink, Nachtblau, Waldgrün, Graphit (`src/tokens/colorWays.ts`, Auswahl `ColorWayPicker`). Wo diese
  Regeln „orange“ sagen, ist die gewählte Farbe gemeint. Ton in Ton: Hintergrund, graue Flächen und Leisten bekommen einen Hauch davon; nur Orange behält das neutrale Grau.
  Der offene Tab der unteren Leiste und die Hauptaktion auf dunklen Leisten haben immer **genau** diese Farbe (`colors.navAccent`), nie einen
  milchigen Ton; dafür ist die Leiste bei dunklen Farben fast schwarz. Auf Fotos und im Editor-Bild gilt `colors.accentOnMedia`.
  Neue Farbe = ein Eintrag in `COLOR_WAYS`; `readability.test.ts` prüft alle Farben in Hell und Dunkel.
- **Lesbar für alle:** Kleine Schrift braucht mindestens 4,5 : 1 (Test `readability.test.ts`). Auf der Farbe stehen Schrift und Symbole
  in `colors.accentOn` (Anthrazit auf Orange und Pink, Weiß auf den dunklen Farben), nie fest weiß; auf dem orangen Kopf in `colors.headerText`. „Löschen“ auf einer dunklen Leiste
  ist `colors.navDanger`. Weiß auf Orange bleibt nur bei Formen ohne Schrift (Schalter-Knopf, Griffe).
- **TalkBack:** Jeder `SettingsSwitch` bekommt die Worte seiner Zeile als `accessibilityLabel`, jeder Seiten-, Sheet- und Dialogtitel
  `accessibilityRole="header"`. Was sich nur ziehen lässt, bietet zusätzlich „Nach vorne“ / „Nach hinten“ an (`stickerSpoken.ts`).
- **Tippflächen:** `EditorButton` und Farbfelder reagieren bis zur Mitte der Lücke zum Nachbarn; das Aussehen bleibt.
- **Schmale Fenster** (unter 360 dp): Beschriftungen gehen eine Stufe kleiner und Knöpfe zeigen nur das Wort (`ui/narrow.ts`).
- Schrift Inter, Gewicht über `fontFamily: Fonts.semibold` usw., nie `fontWeight`.
- Große Systemschrift: Texte wachsen höchstens bis `MAX_FONT_SCALE` (1,3) mit. Dafür `Text`/`TextInput` aus `src/components/ui/Text` nehmen.
  Wörter auf Knöpfen und in Reihen gleich breiter Teile sind `LabelText`: Sie wachsen nur so weit, wie das Fenster breiter als 360 dp ist, damit kein Wort abgeschnitten wird.
- **Wenig Höhe** (geteilter Bildschirm, unter 560 dp): Die Editor-Werkzeuge starten eingeklappt, damit das Bild zu sehen ist (`toolsStartFolded`). Die Tablet-Rahmen brauchen Platz: Seitenleiste ab 560 dp, breites Sheet ab 700 dp Höhe.
- Neuer Wert nötig → semantisch benannten Token in `theme.ts` ergänzen.
- Mitteilung und Schnelleinstellung nutzen die Farben aus `res/values/colors.xml` und `res/values-night/colors.xml`.
- **Widgets** haben je eine eigene Farbe (`WidgetAccent`, Seite „Widget anpassen“): „Wie die App“ (Start), die fünf App-Farben mit denselben Werten
  (Test `widgetColors.test.ts`), fünf weitere oder eine eigene. Karten in Hell und Dunkel sind Ton in Ton, bei Orange neutral; „Farbig“ zeigt genau die Farbe.
  Knöpfe auf der Karte nehmen `WidgetPalette.button`/`onButton`, nie festes Orange.
- Der Linter verbietet Farbwerte in `StyleSheet.create` außerhalb von `theme.ts`.

### Icons: eine Linie

- Jedes Icon ist eine Linie mit Dicke 24 auf Raster 256 (Phosphor `weight="bold"`, eigene Icons 2,25 auf Raster 24), Enden und Ecken rund.
- Gefüllt (`fill`) nur: Zahnrad und Magnet im orangen Kopf, der offene Tab der unteren Leiste, der Zustand „ist an“ (Favorit, Mein Stil,
  gewählte Kategorie, ausgewählt, fertig, WhatsApp wartet auf ein Update), Abspielen, Pause, Stopp und Aufnehmen, das Zeichen im Toast und die kleinen Zeichen auf Bildern (Herz, Ton).
- Dünnere Linien (`regular` oder gar kein `weight`) verbietet der Linter (`eslint/iconRules.js`).
- Widgets, Kachel und Benachrichtigung nutzen dieselben Formen (`ic_magnet*`, `ic_brand_magnet_*`, `ic_widget_plus`, `ic_widget_packs`). Nur das App-Icon ist eine eigene Zeichnung.

## 2 · Bewegung

Es gibt genau drei Kurven, alle in `Motion` (`src/theme.ts`). Keine eigenen Federwerte.

| Kurve | Wofür | Gefühl |
| --- | --- | --- |
| `glide()` (`Motion.glide`) | Flächen bewegen: Tabs, ganze Seiten, Pillen, Inhalte wechseln | weich auslaufend (K3), 420 ms, schneller Start, kein Überschwingen |
| `quickGlide()` (`Motion.quickGlideMs`) | Was sofort da sein soll: Sheets, Rückfragen, Pack öffnen | dieselbe Kurve, 260 ms |
| `Motion.snap` | Einrasten: Slider auf Stufe, Sheet auf/zu, Griff an Abspielkopf | straff, ca. 120 ms, kein Nachwippen |
| `Motion.press` | Drücken und Loslassen von Knöpfen | kaum kleiner (`pressScale`), etwas dunkler |

### Moment → Bewegung → Haptik

Diese Tabelle ist die **einzige** Stelle, die festlegt, wie sich etwas bewegt. Jeder Moment in der App ist hier
einer Zeile zugeordnet; neue Stellen nehmen die passende Zeile, statt eine eigene Bewegung zu erfinden. Der Linter
prüft die mit ⚙ markierten Zeilen (`eslint/motionRules.js`, `eslint.config.js`).

| Moment | Bewegung | Baustein | Haptik |
| --- | --- | --- | --- |
| Tipp auf Knopf, Chip, Tab, Zeile, Menüpunkt ⚙ | gibt kaum nach (`pressScale`), etwas dunkler | `PressableScale` (in `Button`, `SettingsRow` …) | – |
| Tipp auf Kachel, Karte, großen Knopf | tief eindrücken (`pressScaleDeep`) | `PressableScale pressedScale={Motion.pressScaleDeep}` | – |
| Auswahl wechselt (Tab, Segment) | Pille gleitet und streckt sich (`glide()`) | `useSlidingIndicator`, `SlidingPill` | – |
| Untere Leiste wechselt zwischen Erstellen und Packs („Glatter Tropfen“) | Die orange Pille wird ein glatter Tropfen: vorn rund, in der Mitte eine weiche Taille, das Ende fließt nach; beim Ankommen gibt er einmal kaum sichtbar nach (`Motion.navDrop`). Keine Zacken, keine Wellen. Schrift und Icon sind nur im Tropfen dunkel (`accentOn`). Ziehen und Seite wischen steuern denselben Tropfen. Reduzierte Bewegung: nur die Pille | `NavDrop` (`NavDrop.kt`, `NavDropView.kt`), `useNavDrop` | `tick` beim Antippen, `snap` beim Ankommen |
| Packs wechselt zwischen „Pack-Liste“ und „Alle Sticker“ | Beide Listen liegen nebeneinander und schieben sich mit `glide()`, nie übereinander; der Umschalter bleibt stehen, seine Markierung gleitet im selben Takt | `PackViewPanes`, `PackViewSwitch` | – |
| Untere Auswahl- und Aktionsleiste | Kapsel gleitet auf die neue Breite (`glide()`, kein Nachfedern), Auswahl-Inhalt und „⋯“ blenden weich um | `BottomNav`, `GallerySelectionBar` | – |
| Wischen zwischen Erstellen und Packs | Seiten folgen dem Finger, Gummiband am Rand, `glide()` beim Loslassen | `TabPager` | `threshold` über der Schwelle |
| An / Aus ⚙ | Pille wechselt Farbe und gibt nach | `SettingsSwitch` | `toggleOn` / `toggleOff` |
| Hinweis, Fehler, Rückfrage öffnet / schließt ⚙ | Hintergrund blendet ein, Karte wächst aus `dialogFromScale`, auf und zu mit `quickGlide()` | `DialogCard` (`showDialog`, `ConfirmDialog`) | – |
| Ganze Seite öffnet / schließt (Einstellungen, Mein Stil, Mülleimer, Pack bearbeiten, Pack empfangen, Vorschau) ⚙ | gleitet von rechts herein (`glide()`), zurück nach rechts (`quickGlide()`) | `PageModal` | – |
| Sheet öffnet / schließt | jedes Sheet steigt von unten auf und sinkt wieder weg (`quickGlide()`), der Hintergrund blendet nur; der Inhalt bleibt, bis es weg ist. Am Griff gezogen rastet es auf/zu (`Motion.snap`) | `SheetModal` + `BottomSheet` | `snap` |
| Leiste oder Hinweis unten erscheint (Auswahl, Sortieren, Pack-Leiste, Toast) | steigt von unten auf und blendet ein (`barIn`), sinkt weg (`barOut`); eine `Toast`-Pille steht immer über der unteren Leiste, nie oben | `barIn` / `barOut` aus `src/motion` | – |
| Sticker gelöscht, Aufnahmen geleert, Ton entfernt | die untere Leiste verwandelt sich 4 s in „Rückgängig“ und zurück; Wisch zur Seite oder nach unten beendet den Hinweis sofort | `undoOverlay` im `BottomNav` | – |
| Element kommt in eine Liste / geht | wächst an seinem Platz (`popIn`), schrumpft weg (`shrinkOut`), Nachbarn gleiten (`listLayout`) | `listMotion` | – |
| Raster baut sich auf | diagonal von oben links (`diagonalIn`) | `listMotion` | – |
| Liste oder Raster lädt | graue Platzhalter atmen (`Skeleton`); ein kleiner Kreisel nur in einem Knopf oder einer Zeile | `SkeletonGrid`, `Button loading` | – |
| Lange drücken startet Auswahl / Ziehen | Element hebt sich an | `useDragToSelect`, `useStickerDrag` | `dragStart` |
| Regler | Skala folgt, rastet auf Stufen ein (`Motion.snap`) | `ScrubRuler` | `tick` / `snap` |
| Kante im freien Zuschnitt / Ebene einrasten | Griff oder Ebene folgt dem Finger, Hilfslinie leuchtet beim Einrasten mit kurzem Puls (`Motion.snapGuidePulseMs`) | `CropEdgeGuides`, `MemeTextLayer` | `snap` beim Einrasten |
| Foto um 90° drehen | Bild rastet im neuen Winkel ein | `TurnTools` | `snap` |
| Lupe am Zuschnitt | Folgt beim Ziehen direkt, blendet beim Loslassen mit `glide()` aus | `CanvasLoupe` | `dragStart` beim Erscheinen |
| Sticker-Magnet an / aus (Pille oben) | Magnet dreht federnd um 45° (`Motion.magnetTurn`, einzige Feder mit Überschwingen) und rastet ein; eine weiße Füllwelle läuft von rechts nach links hinter dem Magneten herein, die Schrift wird Buchstabe für Buchstabe in die Pole gezogen, „AN“ gleitet herein, Teilchen fliegen dauernd zu den Polen. Aus: zurückdrehen, Schrift wird losgelassen | `StickerFangToggle` (`useMagnetAttract`) | `toggleOn` + `snap` beim Einrasten / `toggleOff` |
| „Zum Pack“ nach dem Speichern | Sticker fliegt auf seinen Platz im Raster, Karte gleitet nach unten weg (`quickGlide()`) | `useFlowExit` | – |
| Freistellen: Motive erkannt | Die Umrisse leuchten (weiße Linie, ein oranges Licht läuft herum), bis etwas ausgeschnitten ist | `CutoutStage` (`CutoutStageView.kt`) | – |
| Freistellen: Motiv ausgeschnitten („Punkte“) | Der Hintergrund löst sich vom Motiv nach außen in schrumpfende Punkte auf (1300 ms), dann hebt sich das Motiv leicht (`Motion.cutoutLiftScale`, `Motion.cutoutLift`), zuletzt kommt die Kontur. Zeitpunkte: `Motion.cutoutDots`. Selbst gemalt: nur weiches Abdunkeln (`quickGlide()`). Reduzierte Bewegung: nur Einblenden | `CutoutStage`, `useCutoutArrival` | `snap`, wenn sich das Motiv hebt |
| Freistellen: Strich losgelassen, Stiftgröße eingestellt | Strichfarbe bzw. Kreis in der Mitte blenden aus (`quickGlide()`, der Kreis nach `Motion.penSizeHoldMs`) | `CutoutStage`, `PenSizeHint` | – |
| Freistellen: Ergebnis ändert sich | Altes und neues Bild blenden über (`Motion.swapMs`), nie ein leeres Bild dazwischen; „Vorher“ blendet mit `quickGlide()` um | `SwapImage` | – |
| Freistellen: Video oder GIF wird erkannt | Scan-Welle (`Motion.cutoutScanMs`), danach „Punkte“ wie beim Foto | `CanvasWorking` | – |
| Galerie → Editor | Nur das Bild fliegt: aus seiner Kachel auf die Arbeitsfläche (`quickGlide()`), Grund und Werkzeuge blenden dabei über die Galerie. Zurück genauso, das Bild landet auf seiner Kachel und blendet dort in sie über. Die Galerie bleibt die ganze Zeit dahinter stehen, nie eine leere Fläche | `useEditorHeroTransition`, `EditorHeroWrap`, `morphMath.ts`, `useEditorCover` | – |
| Editor ohne Kachel (Kamera, Text, „Bearbeiten“, Zwischenablage) | wie eine ganze Seite: von rechts herein (`glide()`), zurück nach rechts (`quickGlide()`) | `useEditorHeroTransition` | – |
| Pack öffnet / schließt | Die ganze Pack-Seite wächst verkleinert aus ihrer Karte (`quickGlide()`), auf dem ersten Stück (`Motion.morphFade`) blendet sie über die echte Karte. Zurück genauso, nie eine leere Karte. Ist die Karte nicht zu sehen: nach rechts hinaus | `GrowFromCard`, `morphMath.ts` | – |
| „Startseite“ nach dem Speichern | Karte gleitet nach unten weg, Sticker und Grund blenden über der Startseite aus (`quickGlide()`) | `useFlowExit` | – |
| Sticker-Stapel verschieben | Stapel fächert auf (`±Motion.stackFanDeg`), Ziel-Pack wächst entgegen (`Motion.stackTargetScale`); Abbruch gleitet zurück | `PackMoveLayer`, `MoveTraySlot` | `tick` beim Zielwechsel |
| Export-Vorschau neigen | 3D-Tilt (`±Motion.previewTiltMaxDeg`) mit Glanzreflex am Finger, federt beim Loslassen zurück (`Motion.previewTiltSettle`) | `StickerStage` | – |
| WhatsApp-Fortschritt & Hinweise | Großer Knopf wird grün, „WhatsApp“ daneben orange (`quickGlide()`), Toast-Pille morpht Breite und Icon, Undo-Chip läuft mit Linie ab | `SavedPanel`, `PackDetailHero`, `Toast`, `RemovedChip` | – |
| Editor-Feinschliff | Rückgängig/Wiederholen nicken (`±Motion.iconNudgeDeg`), Stern pulst (`Motion.iconPulseScale`), Tab-Icons tauschen weich | `EditorTopBar`, `ModeBar` | – |
| Ton-Aufnahme beginnt | Das Mikrofon bleibt an seinem Platz, ein Ring darum folgt der Stimme (`Motion.recordRing`), die Tonspur blendet ein, Pfeile zu Mülleimer und Schloss leuchten nacheinander auf (`Motion.recordArrowsMs`). Reduzierte Bewegung: Ring und Pfeile stehen | `HoldMic`, `RecordSurface`, `SlideArrows` | `dragStart` beim Berühren, `snap` beim Ende |
| Aufnahme schieben | Das Mikrofon folgt dem Finger und rastet ab `Motion.recordTargetPx` mit `quickGlide()` auf dem Ziel ein; zurückschieben löst es wieder | `HoldMic`, `useHoldToRecord` | `snap` beim Einrasten, `success` bei „Übernehmen“ |
| QuickTiles & Inbox | Design-Icon dreht sich, kurzes Rütteln bei Vibration an (`Motion.tileShakeDp`), Sync-Symbol dreht (`Motion.syncSpinMs`); neue Aufnahmen lassen sich wegwischen | `QuickTiles`, `CaptureInbox` | `threshold` beim Wegwischen |
| Homescreen-Widgets | Magnet dreht beim Schalten. Im aktiven Zustand ziehen zwei Teilchenströme aus den rechten Ecken zu seinen Polen. Gewählte Ansichten wechseln weich, die Slideshow nutzt Magnet oder Stapel und neue Sticker rücken im Raster nach. Feste Ansichten bleiben sichtbar. Bei reduzierter Bewegung bleibt die erste gewählte Ansicht stehen. Werte und Bahnen stehen in `tools/widget-motion/generate.py` | `StickerWidgets`, `WidgetMotion` | keine |
| Sticker wird erstellt | Karte gleitet einmal nach unten, der Sticker wächst dabei an seinen festen Platz (`glide()`). Dahinter pulsiert die Punktmatrix: ein Ring läuft vom Sticker nach außen, Orange steigt mit dem echten Fortschritt, ein zweiter Ring räumt auf (`Motion.progressClearMs`). Prozent und „Abbrechen“ erst nach `Motion.progressDetailsMs`. Reduzierte Bewegung: die Welle steht, nur der Füllstand steigt | `FlowCard`, `FlowSticker`, `DotMatrix` (`DotWaveView.kt`) | – |
| Sticker gespeichert | Zahl rollt weiter, Balken wächst, Knöpfe blenden ein; Konfetti beim ersten und 30. Sticker | `PackLine`, `SavedPanel` | `success` |
| Pack wählen | Ein oranger Rahmen gleitet zum Pack (`glide()`), kein Haken | `PackStrip` | – |
| Sticker zum Pack hinzugefügt | – | – | `add` |

- **Zwei Zeiten für Hinweise** (`noticeMs()` / `useNoticeTimeout()` aus `src/app/noticeTime.ts`, nie ein eigenes `setTimeout`):
  `short` (2,5 s) für Bestätigungen, `long` (4 s) für Fehler, Anleitungen und alles mit Knopf („Rückgängig“, „Füllen“).
  Androids Einstellung „Zeit zum Reagieren“ verlängert beide. Anzeigen am Finger (Zuschnitt-Größe, Wert an der Kurve)
  sind keine Hinweise und gehen kurz nach dem Loslassen.
- **Übergänge haben immer beide Seiten:** Was darunter liegt, steht schon da, bevor sich etwas bewegt, und bleibt bis zum
  Ende stehen. Eine frisch geöffnete Seite bewegt sich erst, wenn sie gezeichnet ist (`afterPaint`), sonst fehlt der Anfang.
- Übergänge schwingen nicht über (Ausnahme: der Magnet der Sticker-Magnet-Pille). Eigene Federwerte meldet der Linter (`motion/no-own-spring`). Für `glide()` gelten 420 ms, für `quickGlide()` 260 ms.
  Beim Wischen übernimmt der Finger die sichtbare Position. Bei Abbruch bleibt der gewählte Tab das Ziel.
- Bei „Animationen entfernen“ dunkeln Knöpfe beim Drücken nur ab und behalten ihre Größe.
- Ränder geben mit Gummiband-Widerstand nach (`rubberBand`).
- „Animationen entfernen“ im System wird respektiert: Reanimated macht das automatisch, eigene Schleifen mit `requestAnimationFrame` fragen `useReducedMotion()` und springen dann ans Ziel. Kein eigener Schalter in der App.
- Shared Values nur mit `.get()` / `.set()`.

### Anwendung der Design-Engineering-Skills

- Die Position während einer aktiven Geste auf dem UI-Thread aus der Fingerbewegung ableiten.
  Beim erneuten Greifen von der sichtbaren Position ausgehen. Nach dem Loslassen die vorhandene
  Kurve und bei Bedarf die Loslassgeschwindigkeit verwenden. Bei Abbruch keine Fachaktion auslösen.
- Für Bewegung zunächst Transform und Deckkraft prüfen. Framezeiten und Engpässe anhand desselben
  Ablaufs und Buildtyps vor und nach einer Änderung vergleichen.
- Für UI-Audits synthetische Grenzfälle verwenden. Schmale und breite Fenster, Drehung,
  Systemschrift, Hell und Dunkel sowie reduzierte Animationen prüfen. Größere visuelle Änderungen
  erst nach Freigabe umsetzen. Testdaten bleiben in Fixtures oder Emulatoren.
- Upstream-Beispiele an Gesture Handler v3, Reanimated und die vorhandenen Projektbausteine
  anpassen. Browser-APIs, Web-Abhängigkeiten, Expo Router und direkte Haptik-Aufrufe entfallen.

## 3 · Haptik

Nur über `haptic('…')` aus `src/motion` (respektiert den Schalter „Vibration“). Dezent: Es vibrieren nur
„körperliche“ Momente. Ein normaler Tipp auf Tab, Chip, Segment oder Knopf vibriert nicht, die Animation
antwortet schon. Einzige Ausnahme ist der Tab-Wechsel in der unteren Leiste (Glatter Tropfen, Flori 26.12.). Gespielt wird nativ über den Vibrationsmotor (`StickerHaptics.kt`, Stärken in
`HapticSpecs.kt`), unabhängig von Androids Berührungs-Vibration: es gilt nur der App-Schalter. Ein Ereignis = eine Haptik:

| Ereignis | Haptik |
| --- | --- |
| Slider überquert einen Teilstrich, Seite in der Großansicht gewechselt | `tick` (sehr leicht) |
| Slider rastet auf benannter Stufe ein, Sheet rastet auf/zu, Rahmen per Antippen gefunden | `snap` (straffer Klick) |
| Geste über Schwelle (Sheet schließt gleich, Slider-Ende) | `threshold` |
| Lange drücken startet Auswahl / Ziehen | `dragStart` |
| Untere Leiste: Tropfen löst sich / kommt an | `tick` / `snap` |
| Sticker zum Pack hinzugefügt | `add` |
| Sticker gespeichert | `success` |
| Schalter an / aus | `toggleOn` / `toggleOff` (aus leiser), über `toggleHaptic(v)` |

Der Linter verbietet `expo-haptics` überall; Haptik läuft nur über `haptic()`.

## 4 · Bausteine

**Jede Farbe hat eine Aufgabe:**
- Gewählter Knopf oder Listeneintrag: `colors.controlOn` mit `colors.controlOnText`, nie Orange. Gewähltes **Bild** (Sticker, Medium,
  Pack-Vorschau): oranger Ring, weil eine Fläche das Bild verdecken würde.
- Orange Fläche: nur die Hauptaktion, der offene Tab der unteren Leiste und eingeschaltete Schalter.
- Rot (`danger`): alles, was löscht, auch „Pack löschen?“, obwohl der Mülleimer es 30 Tage aufhebt.
- Sheets rücken ihren Inhalt nicht selbst ein; den Rand setzt `BottomSheet`.

| Aufgabe | Baustein | Wo |
| --- | --- | --- |
| Zwischenüberschrift über Karten und in Sheets | `SectionLabel`, normale Schreibweise, nie Großbuchstaben | `src/components/ui` |
| Name oder Suchbegriff eingeben | `TextField` (52 hoch, Rahmen beim Tippen orange, Zähler mit `counter`) | `src/components/ui` |
| Auswahl, Schalter, Aufklapp-Knopf im Editor | `EditorButton` (eine Knopfform) | `src/components/ui` |
| An/Aus in den Einstellungen | `SettingsSwitch` (animierter Schiebeschalter `SettingsToggleTrack`, orange an / grau aus); Seiten der Einstellungen über `SettingsHome` | `src/components/Settings` |
| Einstellungen untereinander | `ToolRow` in `ToolRows` (graues Wort links) | `src/components/ui` |
| Elemente auf dem Sticker | `ElementStrip` in Zeichenreihenfolge, jeder Chip mit Griff zum Sortieren, Ebenenkarte durch langes Drücken, × im gewählten Chip löscht sofort (`RemovedChip`: „Gelöscht · Rückgängig“) | `EditorScreen/text` |
| Zahlenwert einstellen | `ScrubRuler` (im Editor mit `compact`) | `src/components/ui` |
| Farbe wählen | `ColorPanel` (7 eigene Felder, Pipette; Farbrad per langem Druck) | `src/components/EditorScreen` |
| Werkzeug wählen | `SegmentedTabs` mit Icon und `shape="control"` (Kopfreihe 40, Ecken wie die Knöpfe, #339) | `ui` |
| Unten eingeblendete Fläche | `BottomSheet` (in einem Modal: `SheetModal`) | `src/components/ui` |
| Sticker als Kachel | `StickerTile` | `src/components/ui` |
| Teilen (Sticker, Auswahl, Pack) | `ShareSheetModal` + `useShareSheet` | `src/components/share` |
| Aktionen auf Stickern | `StickerActionBar` | `src/components/PacksTab` |
| Sticker in ein anderes Pack | `PackMoveLayer` (dunkle Leiste, 1–3 Reihen, Ziehen oder Tippen; `usePackMove`) | `src/components/PacksTab` |
| Sticker groß ansehen | `StickerViewer` | `src/components/PacksTab` |
| Laden (Inhalt kommt gleich) | `SkeletonGrid`, `SkeletonPackCards` (graue, ruhig pulsierende Kacheln statt Ladekreis) | `src/components/ui/Skeleton.tsx` |
| Fortschritt | `ProgressRing` | `src/components/PreviewExportModal` |
| Sticker-Magnet-Symbol (Magnet, `filled`/`outline`) | `StickerFangIcon` (Android: `ic_magnet`, `ic_magnet_outline`, Benachrichtigung `ic_stat_magnet`; Quellen in `assets/brand`) | `src/components/ui` |
| Knopf | `Button`, `GlassButton`, `PressableScale` | `ui`, `motion` |
| Farbwirkung aufs Bild („Look“) | `lookOps` / `previewFilter` (Kotlin `LookColors`: gleiche Formeln wie CSS-Filter) | `src/look` |
| Gemalte Linien | `PenLayer` malt; jede Linie ist danach eine Ebene (`lineMath.ts`, `LineDrawing`) wie Text und Sticker | `src/components/CropCanvas` |
| Zurück-Taste / -Geste | `useBackLayer` | `src/navigation` |

### Editor-Knöpfe (ein Finish für alle Tabs)

- Tokens in `src/theme.ts`: `Control.height` 34, `Control.gap` 4, `Control.rowGap` 10, `Control.labelWidth` 50,
  `Control.swatch` 24 / `swatchWide` 28, `Radii.control` 10, `Radii.swatch` 6; Farben `control`, `controlOn`,
  `controlOnText`, `selection` (hell und dunkel in `tokens/colors.ts`).
- Eine Knopfform: grau, gewählt dunkel (hell) bzw. weiß (dunkel). Keine gemischten Kacheln, Pillen und Segmente in einem Tab.
- Wo Symbole allein unklar wären (Text-Effekte), steht das Symbol über einem kurzen Wort: `EditorButton stacked` (`Control.tallHeight` 48).
- Jede Reihe beginnt mit einem kleinen grauen Wort. Aufklapp-Knöpfe zeigen ihren Wert und klappen ihr Feld direkt darunter auf.
- Farbfelder sind eckig und gehören dem Nutzer: geändert wird ein Feld per langem Druck (gespeichert, in allen Farbreihen gleich), „Standardfarben“ setzt zurück. Lange drücken öffnet für dieses Feld das Farbrad (Farbfeld, Hex-Code, zuletzt genutzte Farben). Hinter einem Strich folgt nur die Pipette; eine Farbe aus dem Bild zeigt sich danach im Pipetten-Feld. Kein Farbrad-Knopf, kein „+“.

- Im Zuschnitt erscheint das Raster beim Ziehen. Der Raster-Schalter unter „Hilfe“ lässt es dauerhaft sichtbar. Bereits gespeicherte Einstellungen gelten weiter.
- Mehrere bewegte Bereiche in einer Aufnahme (#462): die übrigen haben einen weiß gestrichelten Rahmen (`AreaFrames`), „Auto“ zeigt Punkte. Tipp auf den Rahmen (`snap`) oder nochmal auf „Auto“ wechselt.
- Der erste Hinweis zum Finden des Rahmens endet beim Antippen des Bildes oder nach der langen Hinweis-Zeit. Langes Drücken auf den Raster-Schalter ruft ihn wieder auf.

### ScrubRuler (alle Zahlenwerte)

- Im Editor mit `compact`: die Skala liegt im grauen Knopffeld, der Wert steht rechts daneben.
  `valueView` zeigt statt der Zahl etwas Sichtbares (Stift: ein Punkt in echter Dicke und Farbe).

- Die orange Nadel steht fest in der Mitte, die Skala gleitet unter dem Finger.
- Jeder Schritt ist ein Teilstrich (`tick`), jede fünfte Linie ist lang.
- Benannte Stufen sind Magnete: in der Nähe bleibt der Wert auf der Stufe stehen und rastet
  straff ein (`Motion.snap` + `snap`-Haptik); die Nadel wird kurz breiter, der Name der Stufe orange.
- Loslassen mit Schwung: die Skala läuft aus und rastet am Ende auf einen Schritt ein.
- Tippen links/rechts der Nadel = ein Schritt, Doppeltipp = Standardwert.
- Bereich, Schritt und Stufen stehen als `*_RULER` in `EditorScreen/editorOptions.ts`.

### Zuschnitt → Drehen

- Drehen, Winkel über zwei Rasterreihen, Horizont. Eine Schrägstellung lässt durchsichtige Keile an den Bildrändern. „Ecken füllen“ erkennt und füllt sie wie andere leere Ecken.
- „Linie“ aktiviert das Ziehen auf dem Bild. Die Linie ist durchgehend weiß mit dunklem Schatten, mit zwei Pillen quer zur Linie. Die Endpunkte und die Linie selbst sind verschiebbar. Zwei Finger zoomen weiterhin.
- An Elementen bleiben beim Schließen der Kette die gezogenen Proportionen erhalten. Die seitlichen Griffe und Rahmenkanten haben größere, adaptiv begrenzte Greifbereiche.

### Zuschnitt → Rundung

- Vier Reihen: Vorlage (Eckig, TikTok, eigene Rundung), Ecken (Alle oder einzelne Ecken), Rundungs-Regler und Hilfe („Ecken füllen“). Vorlagen und Regler gelten für die gewählten Ecken. Bei unterschiedlichen Werten steht am Regler ein Strich. Die Rundung, Kontur und abgeschnittenen Ebenen folgen jeder Ecke einzeln, auch beim Export.

### Zeitleiste

- „Trimmen“ hat zwei Unter-Tabs: „Zeitleiste“ und „Ton“ (auf Tablets zwei Karten). Bild- und Ton-Spur sind immer
  gleich hoch und beide immer da; ohne Ton steht in der unteren „Eigenen Ton hinzufügen“.
- Was im Sticker landet, ist eine orange Karte (`ClipCard`) mit weißen Griffen, der Rest ist blass. Gekoppelt gehen Karte
  und Griffe durch beide Spuren, gelöst hat jede Spur ihre eigenen. Stummer Ton macht die Karte grau. Die Kette steht
  immer rechts neben den Spuren, die Abspielstelle ist nur ein weißer Strich.
- Finger auf einer Spur misst man mit `trackTouch.ts` (Weg auf dem Bildschirm), nie mit `locationX` während des Ziehens:
  sonst springt der Griff, sobald der Finger die Spur verlässt.
- Darunter stehen zwei Reihen mit drei gleich breiten Spalten: „Feinschnitt“, „Alles zeigen“ (zeigt sie alles: „1 Durchlauf“),
  „Ablauf“; dann „Standbild“, „Kurven“ und die Skala für Länge und Flüssigkeit. „Ablauf“, „Feinschnitt“ und „Kurven“
  tauschen diese Reihen an Ort und Stelle, es geht nie eine neue Seite auf.
- „Feinschnitt“ (Knopf oder Griff lange halten, `dragStart`): Rad mit ‹ › für ein Bild (`tick`), darunter die Griffe. Jeder
  andere Griff ist auch direkt auf der Spur antippbar; das Rad läuft mit, wenn man am Griff zieht.
- Steht die weiße Linie, bietet die untere Reihe „Anfang hierher“ und „Ende hierher“ an. Zeit und Bildnummer stehen nur
  im Bild, solange etwas eingestellt wird.
- Ein gelöster Ton bleibt im Clip: Sein Fenster steht fest, Ziehen verschiebt nur den Ton darunter.
- „Kurven“ zoomt die Zeitleiste auf den Ausschnitt: Tempo als weiße Linie auf der Bildspur, Lautstärke als dunkle Linie
  auf der Tonspur. Tipp auf eine leere Stelle setzt einen Punkt, Ziehen verschiebt ihn (`snap` bei 0,5×, 1×, 2× und
  100 %), langes Drücken wechselt mit `dragStart` zwischen Kurve (rund) und Hart (eckig), Ziehen daneben bewegt die
  Abspielstelle. Ohne Ton nimmt die Bildspur die Höhe beider Spuren ein. Ein- und Ausblenden sind Punkte der Lautstärke.
- Der Lautsprecher links der Spuren schaltet den Ton des fertigen Stickers aus, die Einstellungen bleiben erhalten.
- „Trimmen → Ton“ steht in jedem Zustand auf drei gleich breiten Spalten: „Original“, „Eigener Ton“, „Kein Ton“, dann
  Lautstärke über die volle Breite (`ScrubRuler` mit `fieldLabel`), drei Klang-Schalter und sechs halbe Spalten für die
  Stimme. Ohne eigenen Ton steht dort der Rekorder: Datei, Mikrofon in der Mitte, Freihändig.
- Beim Aufnehmen ist die Tonspur immer gleich breit und füllt sich in der Länge des Stickers. Eine längere Aufnahme
  bleibt erlaubt, ein Strich zeigt dann das Ende des Stickers. Das Mikrofon ist eine einzige Fläche, die nie
  ausgetauscht wird (`HoldMic`), sonst bricht die Aufnahme unter dem Finger ab.
- Die Aufnahme antwortet beim Berühren, das Mikrofon öffnet dahinter. Kurz tippen (`Motion.recordTapMs`) nimmt
  freihändig weiter auf, Halten nur solange der Finger liegt. Ein Hinweis erscheint nur, wenn
  das Mikrofon nicht erlaubt oder belegt ist, und zwar an der Stelle der Überschrift. Alle Aufrufe ans Mikrofon laufen in `useRecorder` nacheinander.
- Mikrofon und Knöpfe daneben springen nie: Beim Halten wird aus „Datei“ der Mülleimer, rechts bleibt das Schloss.
  Man schiebt das Mikrofon darauf (Schloss auch nach oben), in der Mitte steht dann, was Loslassen tut. Erst das
  Loslassen zählt.
- Eine fertige Aufnahme bleibt groß im Rekorder stehen: „Löschen“, „Übernehmen“, „Anhören“. Sie läuft schon im Sticker
  mit. „Übernehmen“ führt zu Lautstärke und Stimme, „Löschen“ holt zurück, was vorher da war. Wer den Tab wechselt,
  behält sie.
- „Ton“ bei einem Bild hat dieselben zwei Unter-Tabs und Reihen (`StillSoundTools`). In der Zeitleiste ist die Ton-Spur
  so hoch wie beide Spuren zusammen, die orangen Griffe wählen höchstens 10 s, „−0,1 s | +0,1 s“ schieben den
  Ausschnitt, „Kurven“ zeigt nur die Lautstärke. Ohne Ton öffnet sich gleich der Rekorder.

### Freistellen

- Die Motiverkennung startet erst, wenn „Freistellen“ offen ist, nie im Hintergrund anderer Tabs: Sie läuft im Prozess
  der App, und ein Absturz dort schließt alles. Es läuft immer nur eine zur Zeit (`CutoutTurn.kt`).
- Zwei Unter-Tabs: „Motiv“ (was bleibt) und „Rand“ (wie die Kante aussieht). Tablets zeigen beide als Karten.
- Vor dem ersten Schnitt gibt es genau eine große Taste in Orange über drei Reihen: „Motiv ausschneiden“, bei mehreren
  „Beide Motive …“ oder „Alle Motive …“. Darunter „Selbst“: Ausmalen, Umkreisen. Im Bild leuchtet, was man antippen kann.
- Danach vier Reihen: „Motive“ (je Motiv ein Knopf mit Bildchen, Auge „Vorher“, Mülleimer „Von vorn anfangen“), „Stift“
  (Behalten, Entfernen), „Form“ (Pinsel, Umkreisen) und „Größe“ oder beim Umkreisen „Innen“ (Nur Motiv, Ganze Fläche).
- Ohne Stift in der Hand nimmt ein Tipp aufs Bild das Motiv dort dazu oder weg. Das letzte Motiv weg = zurück zum Foto.
- Der Stift wirkt sofort am Finger (Flori 26.12.): Behalten zeigt das Foto, Entfernen das abgedunkelte Foto, die Kontur
  läuft live mit. Darüber liegt der Strich als leichte Farbe mit klarem Rand (`Colors.brushKeep` bleibt, `brushErase`
  kommt weg), damit man ihn auch sieht, wo sich nichts ändert; beim Loslassen verblasst sie. Bei „Nur Motiv“ bleibt die
  Farbe stehen, bis das Ergebnis da ist.
- **Keine Lupe beim Malen.** Am Finger steht nur der Kreis des Stifts (`PenRing`). Für die Kante zoomen zwei Finger, der
  Strich wird dabei im Bild feiner; ein angefangener Strich verfällt beim Zoomen.
- „Größe“ zeigt beim Verstellen den Stift in echter Größe in der Mitte der Arbeitsfläche (`PenSizeHint`), nach dem
  Loslassen steht er noch `Motion.penSizeHoldMs` und blendet dann aus.
- Jeder Strich und jedes Motiv ist ein Schritt für die Pfeile oben. Einen eigenen „Zurück“-Knopf gibt es nicht.
- Wird nichts erkannt, ist „Umkreisen“ schon gewählt und ein Hinweis im Bild sagt, was zu tun ist.
- „Rand“ zeigt vor dem ersten Schnitt eine Karte mit derselben Taste. Die Schere beim Foto sitzt neben der Konturdicke.

### BottomSheet

1. Handle tippen = auf/zu (Griffbereich 48 dp über die ganze Breite, nichts liegt darüber).
2. Herunterziehen nur am Kopf (Griffbereich), nie am Inhalt. Weit oder schnell genug losgelassen = zu.
3. Nach oben ziehen: das Sheet gibt mit Widerstand nach, darunter bleibt alles in Sheet-Farbe gefüllt.
4. Zwischen den Inhalten gilt `Space.md`, seitlich `Space.lg`. Unten bündig: Abstand = Navigationsleiste + `Space.xl`.
5. **Sheets scrollen nie.** Sie sind so hoch wie ihr Inhalt und wachsen nach oben; keine `maxHeight`.
   Waagerecht scrollen (Pack-Karten, Chips) ist erlaubt. Einzige Ausnahme: das Fotoraster der Galerie.
   Werkzeug-Tabs im Editor (seit 10.12.): alle haben **eine feste Höhe** `EditorLayout.toolsHeight` (so hoch wie
   „Text“), damit beim Tab-Wechsel nichts springt. Alles muss hineinpassen; nur die Emoji- und Bilderliste unter
   „Sticker“ scrollt senkrecht in dieser Höhe.
   **Raster (seit 16.12., `ToolGrid` in `src/theme.ts`):** 12 unter der Tab-Trennlinie beginnt die Kopfreihe (40 hoch:
   Elemente-Leiste, Unter-Tabs oder Kopf der Ebenen-Karte), dann 4 Reihen à 34 mit 10 Abstand, unter der letzten
   Reihe 12 frei: 40 + 10 + 4 × 34 + 3 × 10 + 12 = 228. Bedienelemente stehen nach dem grauen Wort (56, nur wo es
   etwas erklärt) auf 12 Spalten mit 4 Abstand; große Elemente (Kreise, Kacheln, Zeitleiste, Karten) belegen genau
   2 oder 3 Reihen. `toolBudget.ts` führt jeden Tab mit seinem Issue; ein Tab auf dem Raster muss die Höhe genau füllen
   (Test `toolBudget.test.ts`). Leere Elemente-Leiste: neben dem + ein kurzer grauer Hinweis.
6. Einen Griff gibt es nur, wenn Ziehen das Sheet auch schließt (`onDismiss`).
7. In einem Modal immer `SheetModal`: es zeichnet randlos unter Status- und Navigationsleiste und
   misst die Ränder im eigenen Fenster, sonst rutscht das Sheet unten unter die Navigationsleiste.
   Jedes andere `<Modal>` braucht `statusBarTranslucent`, `navigationBarTranslucent` und einen `SafeAreaProvider`.

Der Linter prüft 5 und 7 (`eslint/sheetRules.js`), bei jedem Pull Request.

### StickerTile und Kachel-Raster

- Alle Kachel-Raster (Galerie, „Alle Sticker“, Pack-Detail, Galerie-Auswahl, Suche, Pack-Vorschau) teilen denselben Raster-Standard `GridLayout` (`src/theme.ts`, gespiegelt in `GalleryLayoutMath.kt`): `6 dp` Abstand, `12 dp` Seitenrand und spaltenabhängige Ecken (`gridTileRadius`: `12 dp` bis 3 Spalten, `10 dp` bei 4, `8 dp` ab 5 Spalten).
- Der Sticker füllt die Kachel ganz aus.
- Der Rand liegt innen über dem Sticker-Rand, nie außen: nicht gewählt dünn in Kachel-Rahmenfarbe,
  gewählt breiter in Orange. Das Raster springt beim Wählen nicht.

### Teilen

- Es gibt nur ein Teilen-Sheet, **erst Ziel, dann Art**: Vorschau oben, „Wohin“ (WhatsApp, Telegram, Galerie,
  Andere), darunter „Als“ nur mit den Arten, die dieses Ziel nimmt (`packModesFor` in `share/shareLogic.ts`:
  WhatsApp = Pack-Datei/Einzeln, Telegram = Telegram-Pack/Einzeln, Galerie = nur Einzeln, Andere =
  Pack-Datei/GIF-ZIP/Einzeln), eine Zeile, was ankommt, und genau ein Hauptknopf, dessen Text sagt, was passiert.
- Jede Option gibt es nur einmal (Telegram nicht als Art und als Ziel), kein farbiger Hinweis-Kasten.
- In der Pack-Ansicht steht unter „In WhatsApp aktualisieren“ keine eigene Teilen-Zeile: Teilen geht über
  den Knopf im Kopf.

### Pack-Karten

- Liste und Raster zeigen ein Sticker-Vorschau-Raster (3×2 in der Liste, 3×3 im Raster) und den orangen Füllbalken (`FillBar`). Darunter bzw. daneben stehen Name, Art und WhatsApp-Status.
- Die Großansicht zeigt bei Stickern mit Ton einen kleinen Player mit Abspielen, Anhalten, Dauer und Fortschritt. Im Raster bleibt das Tonzeichen.

### Pack-Auswahl in der Übersicht

- Tippen öffnet das Pack. Lange halten wählt die berührte Karte. Weiterziehen wählt den Bereich
  bis zur nächsten berührten Karte in Leserichtung. Im Auswahlmodus ändert Tippen die Auswahl.
- Liste, Raster und Seitenleiste nutzen dieselbe Auswahl. Gemessen werden die Kartenflächen in
  beiden Achsen. Nur sichtbare Kartenflächen zählen. Abstände, Aktionsknöpfe und der Mülleimer starten keine Auswahl.
  Der Mülleimer öffnet sich per Tipp. Im Raster füllt er als Kachel (`TrashTile`) den freien Platz der letzten Reihe,
  sonst bleibt er eine Zeile über die ganze Breite (`TrashRow`). Ein Tabwechsel oder eine Größenänderung beendet das Ziehen.
- Bei Änderungen an Pack-Gesten auf Android prüfen: schmales Fenster, breites Fenster hochkant und quer
  mit Seitenleiste, nach dem Scrollen und nach einem Wechsel der Fenstergröße. Jeweils die zweite Karte
  halten, auf eine weitere ziehen und bei sichtbarem Mülleimer auch diesen halten.

### Sticker im Pack

- Kurz tippen = groß ansehen (seitlich wischen, nach unten ziehen oder Zurück schließt).
- Lange halten und über weitere Sticker wischen = Aktionsmodus mit Mehrfachauswahl (wie in der Galerie): Teilen, Kopieren (im Sheet auch Verschieben), Sortieren, Bearbeiten (öffnet den Editor), Löschen. Ohne gewählten Sticker zeigt sich keine Leiste.
- „Sortieren“ öffnet die dunkle Sortieren-Leiste mit Hinweis oben, Ziel-Packs in der Mitte (Zieh-Griff nur bei mehr als einer Zeile) und orangem „Fertig“-Knopf unten: im Sortieren-Modus hebt kurzes Halten und Ziehen den Sticker (oder Stapel) an – zum Umsortieren im Pack oder Ablegen auf ein anderes Pack. Wird die Ziehgeste abgebrochen, bleiben Reihenfolge und Pack unverändert. „Fertig“ beendet Auswahl und Sortieren. Aktions- und Sortieren-Leiste sind auf dem Tablet genauso breit wie das Sticker-Raster darüber und zentriert.
- Animierte Packs zeigen in der Pack-Übersicht und in der Sortieren-Leiste ruhige Standbilder (erstes Bild, `StickerStillCache`). Im geöffneten GIF-Pack pausiert/startet ein runder Knopf in der Kopfzeile bzw. Infospalte alle Animationen (beim Sortieren/Ziehen automatisch pausiert). Emojis und „Als Pack-Symbol“ stehen in der Großansicht (Sticker antippen) über der Leiste.
  Bei mehreren nur Teilen, Kopieren, Sortieren, Löschen.

### Vom Editor ins Pack

- Ein Bildschirm (`SaveFlow`), nie Karten übereinander. Die Karte hat nur zwei Höhen (`saveFlowLayout`):
  hoch beim Wählen und Ersetzen, niedrig ab „Wird erstellt …“. Auf kleinen Handys werden die Pack-Bilder kleiner, gescrollt wird nie.
- **„Wohin damit?“:** Filter „Mit Platz“, „Zuletzt“, „Alle“ und Suche; Packs mit vier großen Standbildern, zuerst das vorgeschlagene.
  Volle Packs sind blass. Ein Tipp darauf wählt das nächste Pack mit Platz (`saveTarget`), der dunkle Hinweis bietet „Ersetzen“ an.
  Der große Knopf nennt immer das Ziel.
- **„Wird erstellt …“:** Punktmatrix statt Ring oder Balken, mindestens `Motion.minProgressMs`. Gespeichert wird sofort.
  Zurück fragt nach, bevor es abbricht.
- **„Gespeichert“:** groß „In WhatsApp aktualisieren“ (neues Pack: „Zu WhatsApp hinzufügen“), auch wenn WhatsApp das Pack schon hat;
  darunter gleich groß „Startseite“, „Zum Pack“ und „WhatsApp“ (blass, bis WhatsApp bestätigt). „Original löschen“ ist eine Pille unter dem Sticker.
- Keine KB- oder Frame-Angaben.
- **„Zum Pack“:** Die Pack-Seite liegt schon fertig unter dem Bildschirm (`usePackArrival`, nach der Punktmatrix, Galerie einen
  Moment später), mit Standbildern und leerer Kachel für den neuen Sticker. Der Sticker fliegt mit `quickGlide()` auf diese Kachel,
  die Karte gleitet nach unten, der Rest blendet weg (`useFlowExit`). Animationen und Neuladen starten erst nach der Landung.
  Bei reduzierter Bewegung blendet nur alles in `Motion.fadeMs` über.
- „Startseite“ leert erst das Modal und schließt den Editor ein Bild später (sonst bleibt beim Schließen ein grauer Geist stehen).

### Untere Leiste und Filter

- Tippen auf den Tab, der schon offen ist: „Erstellen“ scrollt die Galerie ganz nach oben, „Packs“ geht
  zurück zur Übersicht aller Packs (`BottomNav` → `onReselect`).
- Die schwebende Navigations-Pille (`BottomNav`) liegt über einem weichen Boden-Verlauf in Hintergrundfarbe
  (`colors.bg`) und trägt Schatten (`Elevation.navPill`) samt feiner Kante (`colors.navBorder`), damit sie sich
  ruhig von durchscrollenden Fotos und Stickern abhebt. Der offene Tab zeigt sein Symbol gefüllt (`fill`, „Erstellen“ als
  `PlusSquareSolid`), der andere als Linie (`bold`); im nativen Tropfen (`NavDrop`) sind beide gefüllt.

### Oranger Kopf (Erstellen und Packs)

- **Knöpfe:** weiße Kreise mit orangem Vollton-Symbol (`GlassButton onAccent`, `colors.headerIcon`), auch der Magnet, solange er
  aus ist; ist er an, steht er weiß im orangen Kreis (`colors.headerIconOn`). Das Plus ist `HeaderPlusIcon` (zwei Balken mit runden Enden, 176 lang, 36 dick auf Raster 256). Im dunklen Design ist der Kopf grau, dort bleiben die Kreise gedämpft und nur die Symbole sind orange.
- **Kante:** Galerie, Pack-Liste und Alle Sticker beginnen `HeaderLayout.overlap` über der Unterkante des Kopfes und laufen
  unter ihm durch. Die orange Fläche (`HeaderShield`) liegt über der Liste, ihre runden Ecken schneiden sie ab.
  Die Filterzeile der Galerie scrollt mit (`GalleryGridView.moveHead`). Beim Zoomen mit zwei Fingern
  behält sie ihren Platz (`GalleryHeadPlace`): ganz da oder ganz weg, nie halb und nie springend; war sie weg, kommt sie erst
  wieder, wenn der Zoom ganz oben ankommt. Danach scrollt sie von dort weiter mit. Nie eine Liste gerade am Kopf abschneiden.
- **Eine Leiste:** Sind in der Galerie Medien gewählt, wird dieselbe Pille (`BottomNav`) zur Auswahlleiste
  (`GallerySelectionBar` als Inhalt, Überblendung mit `quickGlide`, bei „Bewegung reduzieren“ sofort). `CreateTab`
  meldet den Zustand per `onSelectionBar` (`SelectionBarState`, Texte und Hauptaktion aus `selectionBarModel`) nach
  `App.tsx`; es gibt nie eine zweite Leiste. Links ×, dann „1 Foto / 1 Video / 1 GIF / n Fotos / n Medien“, rechts die
  orange Hauptaktion: „Bearbeiten“ (1), „Animation“ mit Film-Icon (2–10 Fotos), sonst „Einzelsticker“. „⋯“ bietet bei
  2–10 Fotos „Einzelsticker erstellen“, sonst erklärt es, warum es keine Animation gibt. Solange die Auswahlleiste
  steht, sind die Tabs weder tippbar noch für TalkBack sichtbar und das Wischen zu „Packs“ ist aus
  (`TabPager` `swipeEnabled`). Beim Bauen der Animation zeigt der Hauptknopf „Animation wird erstellt …“; die Auswahl
  bleibt, bis sie gelingt (Fehler: erneut versuchen).
- Filter in Galerie, Packs und „Alle Sticker“ nutzen `Chip` mit der Form der Editor-Knöpfe:
  `Radii.control`, ungewählt `colors.filterIdle` (auf dem Seitenhintergrund; hell weiß, weil `control`
  dort gleich `bg` ist), in kompakten Sheets `colors.control`, ausgewählt `colors.controlOn` / `colors.controlOnText`.
  Die sichtbare Höhe folgt `Control.height`, der Filterleisten-Klickbereich ist 48 dp hoch.
  Zeit-/Sortierfilter in kompakten, nicht scrollenden Sheets behalten die verdichtete Zeilenhöhe.
  Icon-Aktionen teilen die Filterform; die Hauptnavigation und Status-Pills behalten ihre eigene Form.
- Die Filter in Galerie und Packs laufen unter dem Filter-Knopf weich aus (Verlauf in Hintergrundfarbe),
  nie mit harter Kante. Lange Filterreihen scrollen waagerecht, ohne den Tab-Pager mitzuziehen.
- Das Reglersymbol öffnet die Anzeigeoptionen. In der Galerie liegen dort Medienart, Zeitraum, Reihenfolge und Suche nach Dateinamen. In Packs liegen dort Medienart der Packs, Stickersuche, Sortierung und der Wechsel zwischen Liste und Raster.
- Gruppierte Filter-/Ansichtsumschalter verwenden `SegmentedTabs shape="control"`.

### Tablet, Drehen und geteilter Bildschirm

Das Layout richtet sich nach der **Fenstergröße**, nie nach dem Gerät (Splitscreen, Pop-up-Fenster, Foldables):

- **Drehen:** Handys bleiben hochkant, ab 600 dp kleinster Breite dreht die App frei (`OrientationPolicy`).
- **Editor** (`EditorScreen/wide/editorFrame.ts`): unter 600 dp das Sheet wie am Handy; ab 600 dp hochkant das
  breite Sheet mit zwei Spalten (`ControlSizeProvider columns={2} cards`, alle Tabs gleich hoch `WideEditor.sheetToolsHeight`
  = 340 dp). Jede graue **Karte** (`ToolCard` in `ToolCardGrid`: orangenes Icon, Name, Wert rechts) hat dieselbe
  Höhe: Kopf, vier Reihen mit mindestens 44 dp, 8 dp Abstand und Rand. Hochkant stehen zwei Karten nebeneinander, quer untereinander. Der Kartenbereich füllt bei allen Tabs dieselbe Höhe einschließlich der Ebenenleiste bei Text/Stift/Sticker. Die Karten teilen sich den verfügbaren Platz, die Reihen wachsen gleichmäßig bis zur maximalen Knopfhöhe von 64 dp.
  Zuschnitt blättert zwischen Zuschnitt/Rundung und Drehen/Kontur; erneuter Tipp auf den Haupt-Tab oder Wischen wechselt
  die Seite. Beim Wischen folgen die Karten dem Finger und die Seiten laufen in beide Richtungen im Kreis. Punkte zeigen die Seite an, auch bei Text/Stift/Sticker. Look zeigt Filter und Licht, Freistellen Motiv
  und Rand. Handy und Tablet haben dieselben Einstellungen, Farben und Filter. Am Handy zeigt `ToolCard` nur ihren Inhalt. Text / Stift / Sticker
  (`LayerCards`): oben die Leiste „Auf dem Sticker“, darunter der offene Teil als große Karte, die anderen zwei als kleine
  Karten in einer 152-dp-Spalte rechts mit ein paar Live-Einstellungen (`LayerMinis`); Tipp auf ihren Kopf macht sie groß.
  Text groß (`TextGrid`): Schrift, Stil mit Kontur-Regler, eine Farbreihe mit Ziel „Aa“ oder Kontur, Effekt, nichts klappt auf;
  ab 840 dp quer die **Seitenleiste** (`SidePanel`, mit Tab-Leiste 548 dp): Tab-Leiste am äußeren Rand, dieselben Karten
  untereinander (`cards`, eine Spalte; Text / Stift / Sticker: kleine Karten als Reihe unter der großen), „Fertig“ unten. Der Griff (`SideHandle`) ist offen kein eigenes Teil (H2):
  die Innenkante der Karte trägt den Griffstrich, der Greifstreifen reicht halb über das Bild. Nach außen ziehen schiebt
  die Leiste sichtbar mit (ab einem Drittel klappt sie ein), tippen klappt ein und aus, auf die andere Seite ziehen tauscht
  die Seite. Eingeklappt (H1) schaut nur eine weiße Lasche der Karte am Bildschirmrand heraus, mit orangem Strich; ziehen
  oder tippen holt die Karte zurück. Beim Tippen eines Textes klappt sie von selbst ein. „Mein Stil“ (Stern) öffnet auf dem Tablet in der
  Einstellungs-Karte statt der Werkzeuge (`MyStylePanel`, M1): Zurück-Pfeil, „Speichern“, unten „Auf diesen Sticker anwenden“;
  das Bild zeigt Rundung, Kontur und Look gleich live (`livePreview.ts`), Zurück stellt es wieder her. In der Leiste über
  „Mein Stil“ der Pfeil: fragt „Bearbeitung verlassen?“. Die Arbeitsfläche endet über der Gestenleiste, das Bild steht mittig.
- **Knopfgröße:** auf dem Tablet 44 dp (`WideControl`), gelesen über `useControl()`; Bausteine nie mit festem `Control.height`.
- **Bedienseite:** `useHandSide()` (rechts, Linkshänder links); gilt für Editor und Packs, auch in den Einstellungen.
- **Keine Chat-Vorschau** im Editor (Flori 10.12.: entfernt, auch der Knopf „Vorschau“). Wie der Sticker wirklich
  aussieht, zeigt erst „Fertig“.
- **Seitenleiste quer:** die Karten stehen unten und scrollen nicht. Nur die Stickerliste innerhalb ihrer Karte scrollt.
- **Sheets** sind höchstens `SheetLayout.maxWidth` (560 dp) breit und stehen unten mittig.
- **Breite Seiten** ohne Raster (Einstellungen, Mein Stil, Onboarding, Pack empfangen) stehen in einer Spalte von
  höchstens 640 dp in der Mitte (`contentColumn`), große Knöpfe höchstens 400 dp (`buttonsColumn`), Dialog-Karten
  höchstens 400 dp (`ContentLayout.dialogMaxWidth`). Die runden Knöpfe oben in Galerie und Packs sitzen auch auf dem
  Tablet ganz links und rechts am Rand; nur die Sticker-Magnet-Pille bleibt höchstens 400 dp breit in der Mitte.
- **Galerie** quer 4–12 Spalten (Start 7), hochkant 3–8 (Start 4); beim Drehen bleibt die Kachelgröße.
- **Packs** starten auf der Übersicht großer Karten mit 3×3-Vorschau (quer drei, hochkant zwei je Reihe). Ein Pack wächst
  aus seiner Karte und schrumpft beim Zurück wieder hinein; die Übersicht bleibt darunter geladen. Quer zeigt ein offenes
  Pack links eine Infospalte wie ein Album (`PackInfoColumn`, P2: Pack-Symbol groß, Name, Füllbalken, WhatsApp-Knopf,
  darunter die runden Knöpfe), rechts das Raster. Ein offenes Pack zeigt alle 30 Plätze ohne Scrollen (`fitGrid`).
- **Pack-Kopf** (auch am Handy): kompakte Karte (Bild, Name, Anzahl), darunter ein großer WhatsApp-Knopf, der sagt, was er
  tut: orange „In WhatsApp aktualisieren“ mit zweiter Zeile, was fehlt („3 neue Sticker noch nicht drin“, `waSynced`), hell
  „In WhatsApp aktuell ✓“, wenn nichts fehlt. „Auswählen“ ist ein runder Icon-Knopf wie Teilen und Bearbeiten.

## 5 · Zurück

- Jede Ebene, die sich öffnet (Sheet, Menü, Auswahlmodus, Editor, Pack-Detail, Einstellungen),
  meldet sich mit `useBackLayer(offen, schließen)` an.
- Zurück schließt immer nur die oberste Ebene. Auf der Startseite geht die App in den Hintergrund.
- Der Editor hat oben links den Pfeil wie jede andere Seite; Pfeil und Zurück fragen immer „Bearbeitung verlassen?“.
- Rückfragen („Pack löschen?“, „Bearbeitung verlassen?“) sind `ConfirmDialog` im App-Stil, kein `Alert.alert`:
  ein Systemdialog direkt nach dem Schließen eines Sheets geht verloren. Gelöschtes kommt in den Mülleimer, nie „dauerhaft“.
  Nur im Mülleimer selbst ist Löschen endgültig: dort fragt immer ein `ConfirmDialog` mit `danger` (roter Knopf).
- Erfolg (Toast, Haptik, Sheet zu) erst, wenn der native Aufruf geklappt hat; scheitert er, bleibt der alte Stand sichtbar.
- Alle anderen Hinweise, Fehler und Rückfragen laufen über `showInfo` / `showSuccess` / `showError` / `showDialog`
  (`src/components/ui/appDialog.ts`, gezeichnet von `DialogHost`): dieselbe Karte mit rundem Icon und App-Knöpfen.
  `Alert` aus `react-native` verbietet der Linter. Wo eine Zeile ihren Zustand selbst zeigen kann (Kachel schon in den
  Schnelleinstellungen), zeigt sie ihn dort, statt ein Fenster zu öffnen.

## 6 · Texte

- UI-Texte Deutsch, kurz, ohne Fachbegriffe. Code und Kommentare Englisch.
- Ein Wort pro Sache: **Mülleimer** (nie Papierkorb), **Schnelleinstellungen** (nie Schnellstartleiste), **Aufnahmen**
  (nie Inbox), **Screenshots** (nie Screens), **Animiert / Statisch** für Sticker und Packs („GIF“ nur für Dateien),
  **Emojis** (nie Tags), **Pack-Symbol** (nie Icon), **Bild** (nie Frame), **Startseite** (nie Home),
  **Zu WhatsApp hinzufügen** und **In WhatsApp aktualisieren**.
- **Speichern** für Eingaben und Dateien, **Sichern** nur für Sicherungen ganzer Packs, **Fertig** zum Schließen.
- Die App heißt „Instant Sticker“. Nur Dateinamen und der Galerie-Ordner bleiben „Instant-Sticker“.
- Fehler: Der Titel sagt, was nicht geklappt hat („Kachel nicht hinzugefügt“, nie nur „Kachel“). Darunter der Grund und,
  wo es hilft, was man tun kann: `showError(titel, fehler, tipp)`.
- Ehrlich beschriften, was passiert (z. B. „Als Bilder in einen Chat“, wenn Sticker als Bilder ankommen).

## 7 · Neue Entwürfe

Jeder Vorschlag für ein Design-Board startet vom **echten Stand der App**, nicht von alten Entwürfen:

1. Den betroffenen Bildschirm mit `tools/design-ref/` aus dem aktuellen `main` rendern (Ist).
2. Ist schon etwas gebaut (Branch, PR), denselben Bildschirm auch davon rendern (Variante A).
3. Neue Varianten auf diesen Screenshots zeichnen; nur der neue Teil wird gezeichnet, mit den Tokens und
   Bausteinen aus diesem Dokument.
4. Board-Reihe: Ist · A · B · C · D, dazu eine Handy-Ansicht zum Durchwischen.

Ablauf und Befehle: [`tools/design-ref/README.md`](../tools/design-ref/README.md).

### Einstellungen: Übersicht ohne Scrollen

- Schnellzugriffe zuerst, darunter eine kompakte Karte mit den sechs Einstellungszielen und eine einzelne Zeile „Schneller zum Sticker“. Statuswerte bleiben auf der Detailseite und in den Accessibility-Labels.
- `SettingsHome` misst die Fläche unter dem Header; auf breiten Fenstern werden die Ziele zweispaltig angeordnet. Nur bei nicht ausreichend hoher Fläche werden explizite Seiten mit Vor-/Zurück-Schaltflächen verwendet. Keine ScrollView für die Übersicht, keine reduzierten Schriftgrößen und keine Touchziele unter 48 dp. Lange Detailseiten bleiben scrollbar.

### Kontextbezogene Hilfen

Hinweise zeigen zuerst einen konkreten Nutzen und höchstens eine kurze Erläuterung. Längere Anleitungen öffnen sich erst auf Tap; gerätespezifische Aktionen müssen die Verfügbarkeit auf dem Modell berücksichtigen. Nur eindeutig beschriftete Aktionen anzeigen, Warnungen und Fehler nicht verstecken. Die Tipp-Seite nutzt dieselben Filter-Controls wie der Editor und zeigt jeweils nur eine Anleitung ausgeklappt.
