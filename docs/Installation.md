# Installation

## Option 1: Direkt auf dem Android-Handy (empfohlen)

1. Öffne auf deinem Handy den direkten Download-Link:
   **[⬇️ Instant-Sticker.apk herunterladen](https://github.com/FlorianFriebe/instant-sticker/releases/latest/download/Instant-Sticker.apk)**
2. Tippe nach dem Download auf die Datei `Instant-Sticker.apk`.
3. Bestätige ggf. die Android-Rückfrage **„Aus dieser Quelle zulassen“** (für deinen Browser oder Dateimanager).
4. Falls **Google Play Protect** bei der selbst signierten App warnt: Tippe auf **„Weitere Details“ → „Trotzdem installieren“**.

### Updates installieren
Neue Versionen von `Instant-Sticker.apk` kannst du einfach **direkt über die bestehende App drüberinstallieren** – deine erstellten Sticker und Packs bleiben dabei erhalten.

> **Umstieg auf Version 1:** Mit 1.0.0 beginnt die Zählung neu. Apps mit einer Version 2.x melden dieses Update nicht
> von selbst. Lade die neue Datei einmal über den Link oben und installiere sie darüber, deine Sticker bleiben erhalten.
> Danach kommt der Update-Hinweis wieder automatisch.

---

## Option 2: Installation vom PC per USB / ADB

Aktiviere am Handy *Entwickleroptionen → USB-Debugging*, verbinde es per USB und führe aus:

```powershell
adb install -r .\Instant-Sticker.apk
```

---

## Empfohlene Berechtigungen beim ersten Start
* **Fotos & Videos:** Ermöglicht die durchscrollbare In-App Kamera-Roll inklusive Favoriten- und Screenshot-Filter.
* **Mitteilungen:** Damit der Sticker-Magnet dir zeigt, dass er eine neue Aufnahme gefunden hat.
* **Über anderen Apps einblenden:** Nur nötig, wenn neue Aufnahmen sofort im Editor aufgehen sollen.
