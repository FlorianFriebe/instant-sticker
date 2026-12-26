<div align="center">

[Deutsch](README.md) · **English**

<img src="docs/bilder/en/titel.webp" alt="Instant Sticker: Turn anything on your screen into a sticker in seconds." width="100%">

<br><br>

**The Android app that turns screenshots, videos and GIFs into WhatsApp stickers.**<br>
Free, no ads, no account.

<br>

[![Download the app](https://img.shields.io/badge/Download_the_app-FF6117?style=for-the-badge&logo=android&logoColor=252525)](https://github.com/FlorianFriebe/instant-sticker/releases/latest/download/Instant-Sticker.apk)
[![Latest version](https://img.shields.io/github/v/release/FlorianFriebe/instant-sticker?style=for-the-badge&label=Version&labelColor=252525&color=252525)](https://github.com/FlorianFriebe/instant-sticker/releases/latest)

The app itself and the linked guides are currently in German.

</div>

<br>

## Three steps to a sticker

1. **Capture.** Take a screenshot or a screen recording, or pick something from your gallery.
2. **Edit.** The app suggests the crop. Add text, an outline or a cut-out if you like.
3. **Send.** Choose a pack, save, done. The sticker is in WhatsApp.

<br>

<img src="docs/bilder/en/magnet.webp" alt="Screenshot. Caught. The Sticker Magnet pulls new captures into the app for you." width="100%">

### Sticker Magnet

Switch it on once and every new screenshot and screen recording lands in the app by itself. Your camera photos are left
alone. With the Express Magnet, a screenshot even becomes a finished sticker right away.

<br>

<img src="docs/bilder/en/editor.webp" alt="Crop it. Caption it. Done. Every tool in one place, for GIFs and videos too." width="100%">

### Editor

The frame finds the edges of the picture for you. Add text in different fonts, emojis, drawings, filters, outlines and
rounded corners. Save your favourite look as “Mein Stil” (My Style) and apply it with one tap.

<br>

<img src="docs/bilder/en/freistellen.webp" alt="One tap. Cut out. Subjects are detected right on your phone." width="100%">

### Cut-outs

People, animals and objects are detected. Tap what should stay and touch up the details with your finger. It works for
videos and GIFs too, and your picture never leaves the phone.

<br>

<img src="docs/bilder/en/bewegt.webp" alt="It moves. With sound. Up to 10 seconds from videos, GIFs and screen recordings." width="100%">

### Animated, with sound

Trim videos to the best moment and play them faster, slower or backwards. Keep the original sound or record your own.
The app takes care of WhatsApp's size limits.

<br>

<img src="docs/bilder/en/packs.webp" alt="One tap to WhatsApp. As many packs as you like, starting with one sticker." width="100%">

### Packs

Sort your stickers into packs and send them to WhatsApp with one tap. You can also share packs with friends, take them to
Telegram, or keep them in sync across your devices through your own Google Drive.

<br>

## Your pictures stay yours

| No account | No ads | No tracking | No server of ours |
| :---: | :---: | :---: | :---: |
| Install and go | Not later either | No analytics services | Everything happens on the phone |

Google Drive is only involved if you turn on syncing yourself. Details are in the
[privacy policy (German)](docs/Datenschutz.md).

<br>

## Install

1. Open this page on your Android phone and tap
   **[Download the app](https://github.com/FlorianFriebe/instant-sticker/releases/latest/download/Instant-Sticker.apk)**.
2. Open the file and tap **Install**.
3. If Android asks, allow installing from this source.

Install updates over the existing app, your stickers are kept. The app runs on Android 7 and later.

<details>
<summary><b>For developers</b></summary>

<br>

React Native with Expo SDK 58 for the interface, custom Kotlin for everything that touches pictures, videos and WhatsApp.

```bash
npm ci                                      # dependencies
npx tsc --noEmit && npx expo lint && npm test   # checks
cd android && ./gradlew :app:assembleDebug  # build the app
```

The [build guide](docs/Build-und-Entwicklung.md), [project rules](AGENTS.md) and [code map](docs/Code-Karte.md) are in German.

</details>

<br>

<div align="center">
<sub>MIT License · Instant Sticker is not affiliated with WhatsApp or Meta.</sub>
</div>
