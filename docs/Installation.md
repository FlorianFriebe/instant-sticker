# Installation

## Option 1: Direkt auf dem Android-Handy (empfohlen)

1. Öffne auf deinem Handy den direkten Download-Link:
   **[⬇️ Instant-Sticker.apk herunterladen](https://github.com/FlorianFriebe/instant-sticker/releases/latest/download/Instant-Sticker.apk)**
2. Tippe nach dem Download auf die Datei `Instant-Sticker.apk`.
3. Bestätige ggf. die Android-Rückfrage **„Aus dieser Quelle zulassen“** (für deinen Browser oder Dateimanager).
4. Falls **Google Play Protect** bei der selbst signierten App warnt: Tippe auf **„Weitere Details“ → „Trotzdem installieren“**.

### Updates installieren
Neue Versionen von `Instant-Sticker.apk` kannst du einfach **direkt über die bestehende App drüberinstallieren** – deine erstellten Sticker und Packs bleiben dabei erhalten.

> **Einmalig nötig beim Wechsel auf den neuen Signatur-Schlüssel (Dezember 2026):** Alle `v2.0.x`-Versionen sind noch mit dem alten Schlüssel signiert, ab `v2.1.x` mit dem neuen. Android meldet beim Update dann *„App nicht installiert“* bzw. *„Paket steht in Konflikt“*. Deinstalliere die alte Version einmal und installiere die neue. **Achtung:** Dabei werden deine bisherigen Sticker und Packs gelöscht. Alle späteren Updates lassen sich wieder normal drüberinstallieren.

---

## Option 2: Installation vom PC per USB / ADB

Aktiviere am Handy *Entwickleroptionen → USB-Debugging*, verbinde es per USB und führe aus:

```powershell
adb install -r .\Instant-Sticker.apk
```

---

## Empfohlene Berechtigungen beim ersten Start
* **Fotos & Videos:** Ermöglicht die durchscrollbare In-App Kamera-Roll inklusive Favoriten- und Screenshot-Filter.
* **Über anderen Apps einblenden:** Nur nötig, wenn du die schwebende **Aufnahme-Pille** über TikTok nutzen möchtest.
