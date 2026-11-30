# ⚡ Instant Sticker (WhatsApp Meme- & GIF-Sticker fürs S25 Ultra)

Schlanke, werbefreie Android-App zum **ultraschnellen Zuschneiden von Screenshots, GIFs und Bildschirmaufnahmen** direkt in eigene WhatsApp-Sticker-Packs – ohne Freistell-Schnickschnack und ohne 3-Sticker-Mindestzwang.

## Features (Stufe 1 – MVP)
- **Direkt aus der Samsung-Screenshot-Leiste & TikTok „Teilen“ (`ACTION_SEND`):** Springt ohne Hauptmenü sofort in den Zuschneide-Editor.
- **Auto-Laden des letzten Mediums:** Öffnest du die App normal, wird automatisch dein neuester Screenshot bzw. dein neuestes Video geladen.
- **Freier Zuschneide-Rahmen (Finger & S-Pen):** Frei ziehbar über Ecken & Kanten – **kein Quadrat-Zwang** (rechteckige Memes werden unverzerrt mittig auf eine transparente `512×512`-Fläche gelegt).
- **Rahmen & Ecken:** 1-Tap-Wahl für **abgerundete Ecken** (`Eckig`, `Soft`, `Rund`, `Stark`) und **Sticker-Rand** (`Kein Rand`, `Weiß`, `Schwarz`, dünn/dick).
- **GIF- & Video-Unterstützung:**
  - Live-Loop-Vorschau im Zuschneide-Rahmen + **Start-/Ende-Trimmer** (bis 10 Sek.).
  - Vollautomatischer RFC-9649-`Animated WebP`-Konverter (`512×512`), der Framerate und Qualität iterativ anpasst, bis die Datei garantiert **≤ 500 KB** groß ist.
- **WhatsApp Rolling-Packs ohne 3-Sticker-Bremse:**
  - Zwei automatische Packs: **`Schnell-Sticker`** (statisch, ≤ 100 KB) & **`Schnell-GIFs`** (animiert, ≤ 500 KB).
  - Startet intern mit 3 Platzhaltern, die durch deine ersten 3 echten Memes überschrieben werden → sofort ab dem **1. eigenen Sticker** nutzbar.
  - Erhöht `image_data_version` automatisch bei jedem neuen Sticker und legt ab 30 Stickern automatisch Pack `#2` an.

## Installation auf dem Galaxy S25 Ultra

### Option A: Fertige APK direkt aufs Handy kopieren
Kopiere die kompilierte Datei `Instant-Sticker-S25Ultra.apk` (bzw. `android/app/build/outputs/apk/release/app-release.apk`) per USB, Quick Share oder Google Drive/WhatsApp aufs S25 Ultra und tippe sie zum Installieren an.

### Option B: Direkt per ADB vom PC installieren
```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r .\Instant-Sticker-S25Ultra.apk
```

## Eigenständig neu bauen (Windows PowerShell)
```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
cd .\android
.\gradlew.bat assembleRelease
```
