# Instant-Sticker – Leitfaden für KI-Agenten und Mitwirkende

Android-App (React Native + Expo SDK 58 + eigenes Kotlin-Modul), die aus Screenshots,
Bildschirmaufnahmen, GIFs und Videos WhatsApp-Sticker (statisch und animiert, 512×512 WebP) macht.
Nur Android wird ausgeliefert. UI-Texte und Doku sind **Deutsch**, Code und Kommentare **Englisch**.

## Projektaufbau

```
App.tsx                      Root: Tabs (Erstellen / Packs), Editor-Overlay, Settings, Native-Events
src/
  theme.ts                   Design Tokens (Brand, LightColors/DarkColors, Colors, Fonts, Radii, Space, …) – einzige Quelle für Stilwerte
  ThemeContext.tsx           ThemeProvider + useTheme(): aktive Palette (Hell/Dunkel/System)
  types.ts                   Gemeinsame Typen für UI und Native-Bridge
  app/                       App-weiter State aus App.tsx: usePacks, useStickerCatch, useEditorLauncher, useAppBootstrap
  whatsNew/                  Neuigkeiten-Notiz nach Update: notes.ts (Stichpunkte je PR), Logik, Hook
  native/waSticker.ts        Typisierte Bridge zum Kotlin-Modul (WaStickerBridge, waStickerEmitter), setzt bridge/ zusammen
  native/bridge/             Bridge nach Thema: mediaBridge, packsBridge, settingsBridge, nativeModule (Signaturen), nativeStyle
  native/crashLog.ts         Bridge zum lokalen Absturz-Protokoll (CrashLogBridge, installJsErrorLogging)
  motion/                    Bewegung und Haptik: haptic(), PressableScale, useSlidingIndicator, useDragToSelect, TabContent
  components/                Screens und UI-Bausteine
android/app/src/main/java/com/frieb/wasticker/
  WaStickerModule.kt         React-Native-Modul: alle @ReactMethod-Einstiegspunkte, nur dünne Weiterleitungen
  StickerCalls.kt / PackCalls.kt / MediaCalls.kt / SystemCalls.kt
                             Arbeit hinter den Bridge-Methoden (Editor/Export, Packs, Medien, System)
  ActivityRequests.kt        Abläufe mit fremdem Bildschirm: Auswahl, Rechte, Löschen, WhatsApp-Dialog
  BridgeArgs.kt              Optionen aus JS lesen (ReadableMap) und Maps zurückgeben
  WebpStickerEngine.kt       Sticker bauen: Vorschau, statischer und animierter WebP-Export (Größenlimits)
  StickerFrameRenderer.kt    Ein 512×512-Frame: Zuschnitt, Ecken, Rahmen, Freisteller-Kontur, Meme-Text
  MediaFrames.kt             Quellen lesen: Foto (EXIF), GIF-/WebP-/Video-Frames, Trimm-Vorschaubilder
  TrayIcons.kt               Pack-Symbole und Platzhalter-Sticker
  WebpAnimMuxer.kt           Animated-WebP-Muxer (RFC 9649)
  SmartCropDetector.kt       TikTok-Vorschaufenster-Erkennung
  StickerPackStore.kt        Pack-Verwaltung (JSON auf Disk)
  PackBackup.kt / PackBackupModule.kt
                             „Alle Packs sichern“ / „Packs wiederherstellen“ (Bridge: src/native/packBackup.ts)
  CrashLog.kt / CrashReport.kt / CrashLogModule.kt
                             Lokales Absturz-Protokoll; verlässt das Handy nur über „Fehlerbericht senden“
  StickerContentProvider.kt  ContentProvider, den WhatsApp abfragt
  StickerCaptureWatcherService.kt / StickerQuickTileService.kt / WatcherToggleActivity.kt
                             „Sticker-Fang“: Screenshots/Aufnahmen im Hintergrund erkennen
android/app/src/test/…       JVM-Unit-Tests (JUnit)
docs/                        Nutzer-Doku, wird automatisch ins GitHub-Wiki gespiegelt
  Entscheidungen.md          Bewusste Entscheidungen (kein prebuild, kein Sentry …), vor Grundsatz-Vorschlägen lesen
```

**Wichtig:** `android/` ist **eingecheckt und handgepflegt** (kein Continuous Native Generation).
Kotlin-Code, Manifest und Gradle-Dateien dort direkt bearbeiten. `npx expo prebuild` **nicht** ausführen,
es würde die eigenen Kotlin-Dateien überschreiben. Es gibt kein `ios/` und kein Expo Router:
Navigation ist einfacher State in `App.tsx`.

Neue Native-Funktion = drei Stellen (der Test `bridgeContract.test.ts` prüft Namen und Argumentzahl):
`@ReactMethod` in `WaStickerModule.kt` (Arbeit in `*Calls.kt`), Signatur in
`src/native/bridge/nativeModule.ts` + Wrapper im passenden `src/native/bridge/*Bridge.ts`, gemeinsame Typen in `src/types.ts`.

## Konventionen

**Vor jeder UI-Änderung `docs/Design-Regeln.md` lesen.** Dort stehen Farben, Bewegung (`glide()` /
`snap` / `press`), die Haptik-Tabelle und welche Bausteine (`ScrubRuler`, `BottomSheet`, `StickerTile`,
`useBackLayer` …) für welche Aufgabe zu verwenden sind. Der Linter prüft einen Teil davon
(u. a. `eslint/sheetRules.js`: Sheets scrollen nie, jedes `<Modal>` ist randlos; Sheets im Modal über `SheetModal`).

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
- **Werkzeugwahl:** `ToolDial` (runde 50-px-Knöpfe mit Name und Wert, aktiv orange mit `Elevation.accentGlow`)
  oder `SegmentedTabs` mit Icon (Unter-Tabs, Höhe 36).
- **Zahlenwerte:** immer `ScrubRuler` (großer Wert, Strichskala mit auslaufenden Enden, benannte Stufen,
  ▲ unter der nächsten Stufe, Doppeltipp setzt zurück). Bereich, Schritt und Stufen stehen als `*_RULER`
  in `EditorScreen/editorOptions.ts`, nie in der Komponente.
- **Farben:** immer `ColorPanel` (Farbpunkte, Farbkreis „Eigene Farbe“, Hex-Feld, „Zuletzt“).
  Für eine Kontur: Regler mit „Farbe“-Knopf, der zu den Farbpunkten mit „‹ Wert“-Zurück-Chip umschaltet;
  wo Platz ist (Zuschnitt → Kontur), stehen die Farbpunkte direkt unter dem Regler.
- **Icons:** Phosphor, außer „Rundung“ (`CornerIcon`) und „Kontur“ (`RingIcon`) aus `ToolIcons.tsx`.
- **Auswahl, die man vergleicht** (z. B. Schriften): `SegmentedTabs` mit `inactiveTone="primary"`.
- **Höhe:** der Werkzeugbereich ist mindestens `EditorLayout.toolsHeight` hoch; mehr Inhalt lässt das Sheet
  nach oben wachsen, es scrollt nie (wie alle Sheets, siehe Design-Regeln, BottomSheet).
- **Einheiten:** Kontur und Textkontur in px auf dem 512-px-Sticker (Kotlin rechnet um), Rundung in %
  der kürzeren Seite. Format ist `'free'` oder ein Verhältnis `'B:H'` (`AspectLock`).
- **Vorlage:** die „(Ist)“-Artboards im Design-File zeigen den Stand der App; neue Varianten daneben.

### Bewegung und Haptik
- Animationen mit `react-native-reanimated`, Gesten mit `react-native-gesture-handler` (v3-Hooks wie `usePanGesture`).
- Federwerte und Gesten-Schwellen nur aus `Motion` in `src/theme.ts`.
- Haptik nur über `haptic('tick' | 'snap' | …)` aus `src/motion` (respektiert den Schalter „Vibration“),
  nie `expo-haptics` direkt. Nur körperliche Momente vibrieren (kein Haptik auf normalen Taps):
  Regler-Schritt = `tick`, Einrasten = `snap`, langes Drücken = `dragStart`, Speichern = `success`.
- Shared Values mit `.get()`/`.set()` lesen und schreiben (React-Compiler-Lint).

### TypeScript / React
- Funktionskomponenten mit typisierten Props (`interface XProps`). Kein `any`.
- Native-Aufrufe nur über `WaStickerBridge`, nie direkt über `NativeModules`.
- Außerhalb von Android werfen Bridge-Aufrufe; solche Fehler werden bewusst abgefangen.

### Kotlin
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
Komponenten-Tests nutzen `@testing-library/react-native` (v14: `render` und `fireEvent` mit `await`);
Native-Module fehlen in Jest, die Bridge liefert dann ihre Ersatzwerte.

## Claude-Werkzeuge
- **Skills** (`.claude/skills/`, gespiegelt nach `.agents/skills/`): `neue-native-funktion`, `editor-werkzeug`,
  `pr-fertig-machen`. Bei passenden Aufgaben laden.
- **Hooks** (`.claude/settings.json`, Skripte in `scripts/claude-hooks/`): ESLint nach jeder Datei-Änderung,
  Typecheck vor Ende eines Turns (nur wenn `.ts`/`.tsx` geändert), `npm ci` beim Start einer Cloud-Session.

## Git und Releases
- **Jeder Push auf `main` mit Änderungen in `src/`, `android/`, `App.tsx` … baut und veröffentlicht
  automatisch ein Release** (`release-apk.yml`). Änderungen daher über kleine PRs, nicht direkt auf `main`.
- Ein PR = ein Thema. Lieber mehrere kleine PRs als einen großen.
- **Neuigkeiten-Notiz:** Jeder PR, den Nutzer bemerken, hängt in `src/whatsNew/notes.ts` einen Eintrag an
  (nächste `id`, 1 bis 3 kurze deutsche Stichpunkte, je max. 80 Zeichen, ohne Fachbegriffe). Die App zeigt
  nach einem Update einmal alle neuen Einträge. Rein interne PRs (CI, Refactoring, Tests) bekommen keinen.

## Expo-APIs
Expo ändert APIs mit jeder SDK-Version. Vor Code, der Expo-/RN-APIs nutzt, die passende Doku lesen:
`https://docs.expo.dev/versions/v58.0.0/` und `https://docs.expo.dev/llms.txt`. Nicht aus dem Gedächtnis antworten.
