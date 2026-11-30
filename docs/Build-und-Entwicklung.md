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
