# Build & Entwicklung

## Architektur
* **UI / Frontend:** React Native (Expo SDK 58, TypeScript, Phosphor-Icons, Reanimated, `expo-video`)
* **Native Android-Engine (Kotlin):**
  * `WebpStickerEngine.kt` & `WebpAnimMuxer.kt`: `512×512`-Canvas-Renderer (runde Ecken, Rahmen, Meme-Text) + RFC-9649 Animated-WebP-Muxer mit iterativer Dateigrößen-Optimierung.
  * `SmartCropDetector.kt`: Lokale Pixel-Erkennung für TikTok-Kommentar-Vorschaufenster (Hell- & Dunkelmodus).
  * `StickerPackStore.kt` & `StickerContentProvider.kt`: Thread-sichere Rolling-Pack-Verwaltung (`3..30` Sticker) & WhatsApp-IPC-Provider (`avoid_cache = 1`, `WhitelistCheck`).
  * `StickerCaptureWatcherService.kt`, `StickerQuickTileService.kt` & `WatcherToggleActivity.kt`: „Sticker-Magnet“, erkennt neue Screenshots und Bildschirmaufnahmen im Hintergrund.
  * `WaStickerModule.kt`: Brücke zu React Native (alle `@ReactMethod`-Einstiegspunkte).

## Lokal bauen (Windows PowerShell)

```powershell
# Abhängigkeiten & Checks
npm install
npx expo lint
npx tsc --noEmit

# Unit-Tests & Release-APK bauen
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
cd .\android
.\gradlew.bat :app:testDebugUnitTest :app:assembleRelease
```

Die fertige APK liegt danach unter `android/app/build/outputs/apk/release/app-release.apk`.

## Automatisches GitHub Release erstellen
Jeder Push auf `main` mit Änderungen an der App (`src/`, `android/`, `App.tsx` …) startet den Workflow
`.github/workflows/release-apk.yml`. Er baut und veröffentlicht ein neues GitHub Release mit zwei Dateien:

- **`Instant-Sticker.apk`** zum direkten Installieren auf dem Handy,
- **`Instant-Sticker.aab`** (App Bundle) zum Hochladen in die Google Play Console.

Die Version ergibt sich automatisch: der Tag ist `v<Major.Minor aus app.json>.<nächste freie Nummer>`, also `v1.0.0`,
`v1.0.1` und so weiter (`scripts/next-version.js`). Für größere Schritte in `app.json` die Version auf `1.1.0` oder `2.0.0`
setzen, dann beginnt die letzte Stelle wieder bei 0. `versionName` ist derselbe Wert ohne `v`. `versionCode` ist die
Lauf-Nummer des Workflows und damit immer höher als beim vorigen Release, was Google Play und Android-Updates verlangen.
Er läuft seit den 2.x-Versionen ohne Neustart weiter. `release-apk.yml` deshalb nie umbenennen, sonst zählt GitHub ab 1. Lokale Builds ohne
`-PappVersionCode` bekommen `versionCode 1` und `versionName 0.0.0-dev`.

## GitHub-Workflows (CI)
| Workflow | Wann | Was |
| :--- | :--- | :--- |
| `pr-checks.yml` | jeder Pull Request | Typecheck, Lint, JS-Tests, Kotlin-Lint und -Tests (nur wenn `android/` o. Ä. geändert), Workflow-Lint (actionlint). Ein neuer Push bricht den alten Lauf ab. **„PR Checks OK“** fasst alles zusammen. |
| `release-apk.yml` | Push auf `main` (App-Dateien) | Ruft alle PR-Checks auf und baut parallel die signierte APK/AAB. Veröffentlicht wird erst, wenn beides grün ist. Releases laufen nacheinander, nie gleichzeitig. |
| `sync-wiki.yml` | Push auf `main` in `docs/` | Spiegelt `docs/` ins GitHub-Wiki. |

- Gemeinsames Setup (Node, JDK, Android-SDK, Gradle-Cache, `npm ci`) steht in `.github/actions/setup-android-build`.
- Alle Actions sind auf einen Commit-Hash festgelegt (Schutz vor manipulierten Tags). Dependabot öffnet dafür einmal im Monat einen gesammelten Update-PR.
- Jeder Job hat nur die Rechte, die er braucht. Die Signatur-Passwörter sieht nur der Build-Schritt.
- **Robolectric offline:** Die Pixel-Tests brauchen ein Android-Jar (`android-all-instrumented`). Gradle lädt es wie jede andere Abhängigkeit (mit Cache), Robolectric selbst lädt während der Tests nichts mehr. Wer Robolectric oder `@Config(sdk = …)` ändert, muss die Version `robolectricSdk` in `android/app/build.gradle` mit anpassen (Kommentar dort).
- Schlägt ein Kotlin-Test fehl, hängt der Lauf den Test-Bericht als Artefakt `kotlin-test-report` an.

## Release-Signatur (eigener Schlüssel)
Release-APKs werden mit einem privaten Schlüssel signiert, der **nie im Repository liegt**. Android installiert ein Update nur, wenn es mit demselben Schlüssel signiert ist wie die installierte App. Ohne eigenen Schlüssel könnte also jeder eine APK bauen, die sich über deine App installiert.

### 1. Schlüssel einmalig erzeugen
```powershell
keytool -genkeypair -v -keystore instant-sticker-release.jks -alias instant-sticker -keyalg RSA -keysize 4096 -validity 10000
```
Bewahre `instant-sticker-release.jks` und die Passwörter sicher auf (z. B. im Passwort-Manager). **Geht der Schlüssel verloren, können bestehende Installationen keine Updates mehr bekommen.** `*.jks` ist in `.gitignore` eingetragen.

### 2. GitHub-Secrets anlegen
Unter *Settings → Secrets and variables → Actions → New repository secret*:

| Secret | Inhalt |
| :--- | :--- |
| `INSTANT_STICKER_KEYSTORE_BASE64` | Keystore als Base64 (siehe unten) |
| `INSTANT_STICKER_KEYSTORE_PASSWORD` | Keystore-Passwort |
| `INSTANT_STICKER_KEY_ALIAS` | `instant-sticker` |
| `INSTANT_STICKER_KEY_PASSWORD` | Schlüssel-Passwort |

```powershell
# Windows: Base64 in die Zwischenablage kopieren
[Convert]::ToBase64String([IO.File]::ReadAllBytes("instant-sticker-release.jks")) | Set-Clipboard
# Linux/macOS
base64 -w0 instant-sticker-release.jks
```

Fehlt eines der Secrets, bricht der Release-Workflow ab, statt eine mit dem Debug-Schlüssel signierte APK zu veröffentlichen.

### 3. Lokal signiert bauen (optional)
Setze dieselben Werte als Umgebungsvariablen (oder in `~/.gradle/gradle.properties`), mit `INSTANT_STICKER_KEYSTORE_FILE` als Pfad zur `.jks`-Datei:

```powershell
$env:INSTANT_STICKER_KEYSTORE_FILE = "C:\pfad\zu\instant-sticker-release.jks"
$env:INSTANT_STICKER_KEYSTORE_PASSWORD = "..."
$env:INSTANT_STICKER_KEY_ALIAS = "instant-sticker"
$env:INSTANT_STICKER_KEY_PASSWORD = "..."
```
Ohne diese Variablen wird die Release-APK lokal mit dem Debug-Schlüssel signiert. Sie lässt sich dann nicht über eine offizielle Version installieren.
