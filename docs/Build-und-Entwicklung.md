# Build & Entwicklung

## Architektur
* **UI / Frontend:** React Native (Expo SDK 58, TypeScript, `@expo/vector-icons`, `expo-video`)
* **Native Android-Engine (Kotlin):**
  * `WebpStickerEngine.kt` & `WebpAnimMuxer.kt`: `512×512`-Canvas-Renderer (runde Ecken, Rahmen, Meme-Text) + RFC-9649 Animated-WebP-Muxer mit iterativer Dateigrößen-Optimierung.
  * `SmartCropDetector.kt`: Lokale Pixel-Erkennung für TikTok-Kommentar-Vorschaufenster (Hell- & Dunkelmodus).
  * `StickerPackStore.kt` & `StickerContentProvider.kt`: Thread-sichere Rolling-Pack-Verwaltung (`3..30` Sticker) & WhatsApp-IPC-Provider (`avoid_cache = 1`, `WhitelistCheck`).
  * `StickerOverlayService.kt` & `StickerQuickTileService.kt`: Magnetische Floating-Capture-Pille (`MediaProjection` + Hardware-H.264 `MediaRecorder` + `ImageReader`).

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
Sobald du ein Versions-Tag pusht (z. B. `v2.1.0`), baut der GitHub-Actions-Workflow `.github/workflows/release-apk.yml` automatisch **`Instant-Sticker.apk`** und hängt sie an das neue GitHub Release an:

```powershell
git tag v2.1.0
git push origin v2.1.0
```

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
