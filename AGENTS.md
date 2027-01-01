# Instant-Sticker – Leitfaden für KI-Agenten und Mitwirkende

Android-App (React Native + Expo SDK 58 + eigenes Kotlin-Modul), die aus Screenshots,
Bildschirmaufnahmen, GIFs und Videos WhatsApp-Sticker (statisch und animiert, 512×512 WebP) macht.
Nur Android wird ausgeliefert. UI-Texte und Doku sind **Deutsch**, Code und Kommentare **Englisch**.

## Projektaufbau

Grober Überblick hier; **jede einzelne Datei mit Zweck steht in [`docs/Code-Karte.md`](docs/Code-Karte.md)**
(automatisch erzeugt, `npm run codemap`, die CI prüft, ob sie aktuell ist). Jede neue Datei beginnt deshalb mit
einem kurzen Doku-Kommentar (`/** … */`), dessen erster Satz sagt, wofür sie da ist.

```
App.tsx                      Root: Tabs (Erstellen / Packs), Editor-Overlay, Settings, Native-Events
src/
  theme.ts, tokens/          Design Tokens (Farben, Fonts, Radii, Space, Motion …) – einzige Quelle für Stilwerte
  ThemeContext.tsx           ThemeProvider + useTheme(): aktive Palette (Hell/Dunkel/System)
  types.ts                   Gemeinsame Typen für UI und Native-Bridge
  icons.ts                   Alle genutzten Phosphor-Icons, einzeln importiert (nie aus 'phosphor-react-native')
  app/                       App-weiter State aus App.tsx: usePacks, useMainTabs, usePackArrival, useStickerCatch, useEditorLauncher, useAppBootstrap
  whatsNew/                  Neuigkeiten-Notiz nach Update: notes.ts (Stichpunkte je PR), Logik, Hook
  native/                    Bridge zum Kotlin-Code: waSticker.ts setzt bridge/*Bridge.ts zusammen, nativeModule.ts = Signaturen
  motion/                    Bewegung und Haptik: haptic(), glide(), quickGlide(), PressableScale, TabContent …
  components/                Screens und UI-Bausteine
    EditorScreen/            Editor; je Werkzeug ein Ordner: crop/ text/ cutout/ trim/ look/ color/ myStyle/
android/app/src/main/java/com/frieb/wasticker/
  (Wurzel)                   Alles aus dem Manifest: MainActivity, Dienste, Widgets, Kachel, ContentProvider.
                             Diese Klassen nie verschieben oder umbenennen: Android merkt sich ihre Namen
                             (Home-Widgets, Schnelleinstellungs-Kachel, Samsung-Routinen gingen sonst verloren).
  bridge/                    React-Native-Module (WaStickerModule nur dünne @ReactMethods) und die Arbeit dahinter (*Calls.kt)
  render/                    Sticker bauen: WebpStickerEngine, StickerFrameRenderer, WebpAnimMuxer, Text, Look, Kontur
  media/                     Quellen lesen und erkennen: Frames, Galerie, Zuschnitt-/Schleifen-Erkennung, Freistellen
  packs/                     Pack-Speicher (StickerPackStore, Index-JSON), Sichern, Teilen, Empfangen, Telegram
  packs/sync/                Google-Drive-Sync (versteckter App-Ordner im Drive des Nutzers): SyncPlan entscheidet je Pack; in Drive gelöscht wird nur, was `DeletedPacks` kennt
  capture/                   „Sticker-Magnet“-Regeln, Express-Magnet, gespeicherte Einstellungen
  motion/                    Native Zeichnungen in Bewegung: Punktmatrix beim Erstellen (DotWave = Mathe, DotWaveView)
  system/                    Absturz- und Hänger-Protokoll, Cache-Aufräumen, Haptik, Hinweise
android/app/src/test/…       JVM-Unit-Tests (JUnit, Robolectric), im Paket ihrer Klasse
docs/                        Nutzer-Doku, wird automatisch ins GitHub-Wiki gespiegelt
  Entscheidungen.md          Bewusste Entscheidungen (kein prebuild, kein Sentry …), vor Grundsatz-Vorschlägen lesen
  Code-Karte.md              Jede Datei mit Zweck (erzeugt)
```

**Wichtig:** `android/` ist **eingecheckt und handgepflegt** (kein Continuous Native Generation).
Kotlin-Code, Manifest und Gradle-Dateien dort direkt bearbeiten. `npx expo prebuild` **nicht** ausführen,
es würde die eigenen Kotlin-Dateien überschreiben. Es gibt kein `ios/` und kein Expo Router:
Navigation ist einfacher State in `App.tsx`.

Neue Native-Funktion = drei Stellen (der Test `bridgeContract.test.ts` prüft Namen und Argumentzahl):
`@ReactMethod` in `bridge/WaStickerModule.kt` (Arbeit in `bridge/*Calls.kt`), Signatur in
`src/native/bridge/nativeModule.ts` + Wrapper im passenden `src/native/bridge/*Bridge.ts`, gemeinsame Typen in `src/types.ts`.

## Konventionen

**Vor jeder UI-Änderung `docs/Design-Regeln.md` lesen.** Dort stehen Farben, Bewegung (`glide()` /
`snap` / `press`), die Haptik-Tabelle und welche Bausteine (`ScrubRuler`, `BottomSheet`, `StickerTile`,
`useBackLayer` …) für welche Aufgabe zu verwenden sind. Der Linter prüft einen Teil davon
(u. a. `eslint/sheetRules.js`: Sheets scrollen nie, jedes `<Modal>` ist randlos; Sheets im Modal über `SheetModal`).
Dort stehen auch das Teilen-Sheet („erst Ziel, dann Art“, `packModesFor`) und die untere Leiste
(Tipp auf den offenen Tab: Galerie nach oben, Packs zur Übersicht).

### Dateigröße und Aufteilung
- Ziel: **unter ~300 Zeilen pro Datei**. Große Screens werden aufgeteilt in
  - einen Ordner `src/components/<Feature>/` mit `index.tsx` (schlanker Screen, setzt nur zusammen),
  - `use<Feature>…`-Hooks für State, Effekte und Native-Aufrufe,
  - kleine präsentationale Unterkomponenten (Props rein, Callbacks raus, keine Native-Aufrufe),
  - `styles.ts` für `StyleSheet.create`, wenn die Styles groß sind.
- Reine Hilfsfunktionen (Mathe, Formatierung) in eigene `*.ts`-Dateien ohne React, damit sie testbar sind.
- Beim Aufteilen **kein Verhalten ändern**. Refactoring und Feature-Änderungen nie im selben PR.

### Design Tokens
- Farben, Abstände, Radien und Schriftgrößen **immer aus `src/theme.ts`** importieren.
  Keine Hex-/`rgba`-Werte und keine „magischen“ Zahlen für Padding, Margin, Gap, Radius oder Schriftgröße
  in Komponenten.
- Neue und überarbeitete Screens lesen Farben über `useTheme().colors` (Hell und Dunkel), nicht über das
  statische `Colors`. Schrift: `fontFamily: Fonts.semibold` usw. statt `fontWeight` (Inter liegt in
  `android/app/src/main/assets/fonts`).
- Fehlt ein Wert, einen **semantisch benannten** Token in `theme.ts` ergänzen (z. B. `Colors.overlay`),
  nicht einen Einzelwert inline schreiben.
- Ausnahmen: Geometrie, die sich aus Bildgrößen/Gesten berechnet (Crop-Rechteck, Handles), und `0`/`1`/`StyleSheet.hairlineWidth`.
- Der Linter prüft das in `StyleSheet.create`: feste Zahlen für Abstand, Radius, Schriftgröße und Zeilenhöhe sind Fehler
  (Zeilenhöhe als `FontSize.x * Faktor`). Zeichnungen und Handles stehen in `geometryFiles` in `eslint.config.js`.
  Dateien über 300 Zeilen ergeben eine Warnung.

### Editor-Bausteine (für alle Werkzeug-Tabs gleich)
Neue oder überarbeitete Editor-Tabs setzen sich nur aus diesen Bausteinen zusammen, damit Zuschnitt,
Text, Freistellen und Trimmen gleich aussehen und sich gleich bedienen lassen:
- **Eine Knopfform:** jede Wahl, jeder Schalter, jeder Aufklapp-Knopf ist ein `EditorButton` (Höhe `Control.height`,
  Rundung `Radii.control`, grau `colors.control`, gewählt `colors.controlOn`). Werte, die man vergleicht (Schriften),
  zeigen ihr eigenes Aussehen im Knopf. Keine eigenen Kacheln, Pillen oder Kreise für Auswahlen.
- **Reihen:** Einstellungen stehen als `ToolRow` (graues Wort links, `Control.labelWidth`) in `ToolRows`
  untereinander. Unter-Tabs nur, wo eine Seite sonst nicht passt (Freistellen, Trimmen, Look).
- **Werkzeugwahl:** `SegmentedTabs` mit Icon und `shape="control"` (Unter-Tabs in der Kopfreihe, Höhe `ToolGrid.headHeight`, Ecken wie die Knöpfe; auch Zuschnitt seit #298). Text / Stift / Sticker
  wählt man am Editor-Tab selbst: Tipp auf den offenen Tab wechselt weiter (`layerCycle.ts`, drei Punkte im Tab).
- **Zahlenwerte:** `ScrubRuler` mit `compact` in einer `ToolRow` (Skala im grauen Feld, Wert rechts, benannte
  Stufen rasten ein, Doppeltipp setzt zurück). Der große `ScrubRuler` nur noch, wo noch nicht umgestellt.
  Bereich, Schritt und Stufen stehen als `*_RULER` in `EditorScreen/editorOptions.ts`, nie in der Komponente.
- **Farben:** immer `ColorPanel` mit `slots={n}`: die eigenen Farbfelder (`usePalette`, für alle Reihen gleich und
  in der App gespeichert; lange drücken öffnet das Farbrad für dieses Feld, „Standardfarben“ setzt zurück), nach einem
  Strich nur die Pipette (Farbe aus dem Bild, Lupe auf dem Canvas; die genommene Farbe zeigt sich im Pipetten-Feld). Feste Felder nur mit
  `swatches` (z. B. Mein Stil). Eckig (`Radii.swatch`), gewählt = Ring in `colors.selection`.
  Text- und Konturfarbe sind Aufklapp-Knöpfe nebeneinander; das Feld klappt darunter auf.
- **Elemente auf dem Sticker:** `ElementStrip` (Texte, Emoji-Sticker, jede Linie) steht in Text, Stift und Sticker;
  das gewählte Element hat ein ×, Texte und Sticker daneben die Kette (Seitenverhältnis) und die Schere
  (`MemeTextItem.clip`: an der Bildkante samt Rundung abschneiden; neu = ganz, darf in die freie Sticker-Fläche ragen).
- **Icons:** eine Linie für alles (`weight="bold"`, 24 auf Raster 256), gefüllt nur nach der Regel „Icons: eine Linie“ in `docs/Design-Regeln.md` (Linter: `eslint/iconRules.js`). Phosphor, außer „Kanten-Magnet“ (`StickerFangIcon`), „Rundung“ (`CornerIcon`), „Kontur“ (`RingIcon`), „Kurven“ (`CurveIcon`) und „Schere“ (`ScissorIcon`) aus `ToolIcons.tsx`.
- **Höhe:** der Werkzeugbereich ist bei jedem Tab **genau** `EditorLayout.toolsHeight` hoch (so hoch wie „Text“),
  damit beim Tab-Wechsel nichts springt. Alles muss hineinpassen; nur die Emoji- und Bilderliste unter „Sticker“
  scrollt darin. `ToolSheet` setzt `height`, nie `minHeight` (Test `ToolSheet.test.tsx`).
  Darin gilt das Raster `ToolGrid` (Kopfreihe 40, 4 Reihen à 34, 10 Abstand, unten 12, 12 Spalten); `toolBudget.ts`
  führt jeden Tab, und wer auf dem Raster steht, füllt die Höhe genau (Regeln in `docs/Design-Regeln.md` Punkt 5).
  Auf Tablets gelten dieselben Einstellungen in gleich hohen Karten (vier Reihen à 44 dp, Seitenwechsel).
- **Einheiten:** Kontur und Textkontur in px auf dem 512-px-Sticker (Kotlin rechnet um), Rundung in %
  der kürzeren Seite. Format ist `'free'` oder ein Verhältnis `'B:H'` (`AspectLock`). Alles, was nicht in den
  Sticker kommt (auch die abgerundeten Ecken), ist auf der Arbeitsfläche abgedunkelt (`CropMasks`); mit welcher Rundung
  ein neuer Sticker startet, steht in den Einstellungen (`useCornerStart`).
- **Mein Stil** (`MyStyle/MyStyleEditor.tsx`) nutzt genau diese Bausteine: jeder Stil-Teil (`StylePart`) hat dort
  seinen Regler; ein neuer Teil braucht Eintrag in `myStyle.ts`, Regler im Editor und Wirkung in `stylePreviewMath.ts`.
- **Vorlage:** jede Design-Runde beginnt mit dem echten Stand: `tools/design-ref/` rendert die App aus dem Code
  (Ist, und Variante A von einem schon gebauten Branch); neue Varianten werden auf diesen Screenshots gezeichnet,
  nie auf alten Entwürfen. Ablauf in [`tools/design-ref/README.md`](tools/design-ref/README.md).
  Wie jeder Screen am Ende aussehen soll (neueste Entscheidung, bei Widerspruch gültig), steht in
  [`docs/design/soll/`](docs/design/soll/README.md).

### Bewegung und Haptik
- Welche Bewegung ein Moment bekommt (Tippen, Dialog, Seite, Leiste, Laden …), steht **nur** in der Tabelle
  „Moment → Bewegung → Haptik“ in `docs/Design-Regeln.md`. Bausteine: `PressableScale`, `DialogCard`/`showDialog`,
  `PageModal`, `SheetModal`, `barIn`/`barOut`, `listMotion`, `SettingsSwitch`, Hinweis-Zeiten `noticeMs()`. Der Linter (`eslint/motionRules.js`)
  verbietet eigene Druck-Styles mit `pressed`, Modals mit Android-Animation, eigene Federwerte, `Alert` und `Switch`.
- Animationen mit `react-native-reanimated`, Gesten mit `react-native-gesture-handler` (v3-Hooks wie `usePanGesture`).
- Federwerte und Gesten-Schwellen nur aus `Motion` in `src/theme.ts`.
- Haptik nur über `haptic('tick' | 'snap' | …)` aus `src/motion` (respektiert den Schalter „Vibration“),
  nie `expo-haptics` direkt. Nur körperliche Momente vibrieren (kein Haptik auf normalen Taps):
  Regler-Schritt = `tick`, Einrasten = `snap`, langes Drücken = `dragStart`, Speichern = `success`.
- Shared Values mit `.get()`/`.set()` lesen und schreiben (React-Compiler-Lint).

### TypeScript / React
- Funktionskomponenten mit typisierten Props (`interface XProps`). Kein `any`.
- `Text` und `TextInput` aus `src/components/ui/Text` (Schrift wächst mit der Systemschrift höchstens bis `MAX_FONT_SCALE`), nie aus `react-native` (Linter).
- Native-Aufrufe nur über `WaStickerBridge`, nie direkt über `NativeModules`.
- Außerhalb von Android werfen Bridge-Aufrufe; solche Fehler werden bewusst abgefangen.

### Kotlin
- Foto-Freistellen: `SubjectCutout.create` findet die Motive einzeln (`SubjectParts`, mit Umriss zum Antippen). `CutoutRefiner`
  baut daraus und aus allen Pinselstrichen immer das ganze PNG neu (klein beim Malen, 2048 px für den Sticker), die Kante
  macht `CutoutEdge` (Glätte senkt nur Alpha; `EdgeColors` nimmt die Hintergrundfarbe aus weichen Kanten). In JS ordnet
  `cutoutQueue.ts` die Aufträge: einer zur Zeit, nur der neueste zählt; die Kontur endet mit `cutoutClip` am Bildrand (`StickerGeometry.pictureRect`).
- Video-Freistellen (`SubjectCutout.cutFrames`) schneidet nur den Zuschnitt plus Rand aus (`CutoutGeometry.segmentBox`);
  die Hintergrundfarbe dahinter kommt als `cutoutBackground` im Stil.
- Googles Motiverkennung (ML Kit) stürzt auf manchen Handys nativ ab. Sie läuft deshalb nur im Hilfsprozess `:motiv`
  (`SubjectRecognitionService`), gefragt über `SubjectFinder`; ML Kit nie im App-Prozess aufrufen. `MainApplication` startet
  dort nichts von der App.
- Neue Logik möglichst als reine Funktionen/Klassen ohne `Context`, damit sie in `src/test` per JUnit testbar ist.
- Vor Umbauten an `WebpStickerEngine` / `StickerFrameRenderer` / `WebpAnimMuxer` zuerst Tests ergänzen.
  Pixel-Tests mit echtem Bitmap/Canvas laufen über Robolectric (`WebpStickerEngineRenderTest`).
- Kotlin-Stil: ktlint (`.editorconfig`); neue Dateien mit `ktlint --format` formatieren.
- Offene Punkte und Ideen stehen als GitHub-Issues (Labels `technik`, `play-store`, `gerät-nötig`).

## Befehle

```bash
npm ci                       # Abhängigkeiten
npx expo install <paket>     # Pakete IMMER so hinzufügen (SDK-kompatible Versionen)
npx tsc --noEmit             # Typecheck
npx expo lint                # Lint
npm run deadcode             # Toter Code (knip): unbenutzte Dateien, Exporte, Pakete (knip.json)
npm run codemap              # docs/Code-Karte.md neu erzeugen (nach neuen/verschobenen Dateien)
npm test                     # JS-Tests (Jest): src/__tests__/*.test.ts, Komponenten in src/__tests__/components/*.test.tsx
cd android && ./gradlew :app:testDebugUnitTest   # Kotlin-Unit-Tests (Android SDK nötig)
ktlint "android/app/src/**/*.kt" --baseline=android/ktlint-baseline.xml   # Kotlin-Lint (ktlint 1.5.0)
cd android && ./gradlew :app:assembleDebug       # Debug-APK
```

Vor jedem PR: Typecheck, Lint und `npm test` lokal grün. Der Workflow `.github/workflows/pr-checks.yml`
prüft bei jedem Pull Request Typecheck, Lint, toten Code (knip), die JS-Tests, die Kotlin-Unit-Tests und die Workflows (actionlint);
der Release-Workflow ruft dieselben Checks auf. Actions immer per Commit-SHA mit `# vX.Y.Z`-Kommentar pinnen.
Wer Robolectric oder `@Config(sdk = …)` ändert, passt `robolectricSdk` in `android/app/build.gradle` an (Tests laufen offline).
Reine Hilfsfunktionen (`*Math.ts`, `*Logic.ts` …) bekommen einen Test in `src/__tests__/`.
Die CI läuft Jest mit `--coverage`: sinkt die Abdeckung unter `coverageThreshold` in `package.json`, schlägt der PR fehl.
Steigt sie deutlich, die Schwelle im selben PR mit anheben (ganze Prozent, knapp unter dem neuen Wert).
Komponenten-Tests nutzen `@testing-library/react-native` (v14: `render` und `fireEvent` mit `await`);
Native-Module fehlen in Jest, die Bridge liefert dann ihre Ersatzwerte.

## Claude-Werkzeuge

- **Design Engineering für Codex und Claude:** Die projektlokalen Skills liegen spiegelgleich in
  `.agents/skills/` und `.claude/skills/`. Auswahl, Version und Lizenz stehen in
  [Design-Engineering.md](docs/Design-Engineering.md). Für Android gelten die
  [Design-Regeln](docs/Design-Regeln.md) vor den Upstream-Beispielen.
- **Skills** (`.claude/skills/`, gespiegelt nach `.agents/skills/`): `neue-native-funktion`, `editor-werkzeug`,
  `pr-fertig-machen`, `design-runde`, `issue-schreiben`, `feinschliff-pruefen`, `tempo-messen`. Bei passenden Aufgaben laden.
- Offizielle Expo- und Callstack-Skills ergänzen die Arbeit an nativen Modulen, Animation, UI und Geräteprüfungen. Herkunft und Version stehen in [Design-Engineering.md](docs/Design-Engineering.md).
- **Hooks** (`.claude/settings.json`, Skripte in `scripts/claude-hooks/`): ESLint nach jeder Datei-Änderung,
  Typecheck vor Ende eines Turns (nur wenn `.ts`/`.tsx` geändert), `npm ci` beim Start einer Cloud-Session.

## Skill-Auswahl für alle Agents (verbindlich)

Bei jeder Aufgabe vor der Implementierung die folgenden Trigger prüfen und die passende lokale
`SKILL.md` aktiv laden (Codex: `.agents/skills/`, Claude Code: `.claude/skills/`, andere Agents:
`.agents/skills/` direkt lesen, falls keine automatische Erkennung vorhanden ist). Bei mehreren
Themen nur die unabhängigen relevanten Skills und deren benötigte Referenzen laden; keine Voll-Ladung.
Projektregeln, der aktuelle Soll-Stand und die ausdrückliche Aufgabe haben Vorrang. Skills sind keine
Freigabe für neue Bibliotheken, bezahlte Dienste, Netzwerk-Aktionen, Agent-Starts, Redesigns oder Architekturwechsel.

| Aufgabe | Zu ladende Skills |
| --- | --- |
| UI-Änderung, Designsystem, visuelle Qualität | `expo-design-system`, `feinschliff-pruefen`; bei offener Designfrage `design-runde`, bei Edge Cases `break-ui` |
| Native Animation, Gesture Handler, Haptik | `instant-sticker-native-motion` und je nach Aufgabe `animate-expo`, `gestures`, `interrupt-ui`, `choreograph` oder `review-animations` |
| Tablet, Rotation, Fenstergröße, Safe Areas, Barrierefreiheit | `instant-sticker-adaptive-qa`; bei Geräteprüfung `agent-device`/bestehende Testwerkzeuge |
| Ruckler, Rendering, Startzeit, Speicher | `tempo-messen`, `react-native-best-practices`; bei Bewegungsproblemen zusätzlich `instant-sticker-native-motion` |
| Medienpipeline, Export, Speicher, Capture, Sync | `instant-sticker-media-safety`; bei Bridge-Änderung `neue-native-funktion` |
| Kotlin-API bzw. Nebenläufigkeit | `kotlin-api-design` bzw. `kotlin-concurrency-and-flow` (nur betroffene Entscheidung) |
| Native Hänger bzw. Sicherheit | `anr-audit-and-fix` bei ANR; `android-intent-security` und/oder `android-permissions-security` bei betroffenen IPC-/Berechtigungsgrenzen |
| React-Native-Komponententests | `react-native-testing` (installierte Version prüfen) |
| Fehler, Regression, fehlgeschlagener Test | `systematic-debugging` und passender Fachskill |
| Abschluss einer Implementierung | `verification-before-completion`, vor PR zusätzlich `pr-fertig-machen` |

Zu Beginn die ausgewählten Skills knapp im Arbeitsprotokoll nennen. Bei abweichendem oder nicht verfügbarem
Skill die konkrete Einschränkung nennen, keine erfolgreiche Prüfung erfinden. SDK-/API-Angaben gegen die
installierten Versionen und offizielle Doku prüfen. Keine privaten Medien, Secrets oder personenbezogene Daten
in Testartefakte aufnehmen. Bei Skill-Updates beide Verzeichnisse spiegelgleich halten; Herkunft in
[Design-Engineering.md](docs/Design-Engineering.md) dokumentieren.

## Git und Releases
- **Jeder Push auf `main` mit Änderungen in `src/`, `android/`, `App.tsx` … baut und veröffentlicht
  automatisch ein Release** (`release-apk.yml`). Änderungen daher über kleine PRs, nicht direkt auf `main`.
- **Version:** `v<Major.Minor aus app.json>.<nächste freie Nummer>`, seit 27.12.2026 ab 1.0.0 (`scripts/next-version.js`).
  Der `versionCode` ist die Lauf-Nummer von `release-apk.yml`; die Datei nie umbenennen.
- **Vorstellungsseite:** `README.md` (deutsch) und `README.en.md` (englisch) sagen dasselbe und werden zusammen geändert,
  Bilder in `docs/bilder/`. Neue Funktionen im Detail gehören nach `docs/Funktionen.md`.
- Ein PR = ein Thema. Lieber mehrere kleine PRs als einen großen.
- **Neuigkeiten-Notiz:** Jeder PR, den Nutzer bemerken, hängt in `src/whatsNew/notes.ts` einen Eintrag an
  (nächste `id`, 1 bis 3 kurze deutsche Stichpunkte, je max. 80 Zeichen, ohne Fachbegriffe). Die App zeigt
  nach einem Update einmal alle neuen Einträge. Rein interne PRs (CI, Refactoring, Tests) bekommen keinen.

## UI und UX mit mehreren KI-Anbietern

Für Produktentscheidungen und UI-Feinschliff in T3 stehen Rollen, kurze Übergaben und der erste Prüfweg im
[UI-/UX-Arbeitsablauf](docs/design/Arbeitsablauf-UI-UX.md). Bestehende Funktionen bleiben erreichbar.

## Expo-APIs
Expo ändert APIs mit jeder SDK-Version. Vor Code, der Expo-/RN-APIs nutzt, die passende Doku lesen:
`https://docs.expo.dev/versions/v58.0.0/` und `https://docs.expo.dev/llms.txt`. Nicht aus dem Gedächtnis antworten.
