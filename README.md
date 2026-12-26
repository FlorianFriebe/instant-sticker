<div align="center">

**Deutsch** · [English](README.en.md)

<img src="docs/bilder/titel.webp" alt="Instant Sticker: Aus allem, was du auf dem Handy siehst, wird in Sekunden ein Sticker." width="100%">

<br><br>

**Die Android-App, die aus Screenshots, Videos und GIFs WhatsApp-Sticker macht.**<br>
Kostenlos, ohne Werbung, ohne Konto.

<br>

[![App herunterladen](https://img.shields.io/badge/App_herunterladen-FF6117?style=for-the-badge&logo=android&logoColor=252525)](https://github.com/FlorianFriebe/instant-sticker/releases/latest/download/Instant-Sticker.apk)
[![Neueste Version](https://img.shields.io/github/v/release/FlorianFriebe/instant-sticker?style=for-the-badge&label=Version&labelColor=252525&color=252525)](https://github.com/FlorianFriebe/instant-sticker/releases/latest)

[Funktionen](docs/Funktionen.md) · [Installation](#installieren) · [Fragen](docs/WhatsApp-Sync-FAQ.md) · [Datenschutz](docs/Datenschutz.md)

</div>

<br>

## In drei Schritten zum Sticker

1. **Aufnehmen.** Mach einen Screenshot oder eine Bildschirmaufnahme, oder such dir etwas aus deiner Galerie.
2. **Bearbeiten.** Die App schlägt den Zuschnitt vor. Text, Kontur oder Freistellen kommen dazu, wenn du willst.
3. **Verschicken.** Pack wählen, speichern, fertig. Der Sticker liegt in WhatsApp.

<br>

<img src="docs/bilder/magnet.webp" alt="Screenshot. Gefangen. Der Sticker-Magnet holt neue Aufnahmen von selbst in die App." width="100%">

### Sticker-Magnet

Einmal einschalten, dann landet jeder neue Screenshot und jede Bildschirmaufnahme von selbst in der App. Deine
Kamerafotos lässt er in Ruhe. Mit dem Express-Magnet wird aus einem Screenshot sogar sofort ein fertiger Sticker.

[So funktioniert der Sticker-Magnet](docs/Sticker-Magnet.md)

<br>

<img src="docs/bilder/editor.webp" alt="Zuschneiden. Texten. Fertig. Alle Werkzeuge an einem Ort, auch für GIFs und Videos." width="100%">

### Editor

Der Rahmen findet die Bildkanten selbst. Dazu kommen Texte in verschiedenen Schriften, Emojis, Stift, Filter, Konturen und
runde Ecken. Deinen Lieblingslook merkst du dir als „Mein Stil“ und wendest ihn mit einem Tipp an.

<br>

<img src="docs/bilder/freistellen.webp" alt="Antippen. Ausgeschnitten. Motive werden erkannt, direkt auf dem Handy." width="100%">

### Freistellen

Personen, Tiere und Gegenstände werden erkannt. Tippe an, was bleiben soll, und male Feinheiten mit dem Finger nach.
Das klappt auch bei Videos und GIFs, und dein Bild verlässt dabei nie das Handy.

<br>

<img src="docs/bilder/bewegt.webp" alt="Bewegt. Und mit Ton. Bis zu 10 Sekunden aus Videos, GIFs und Bildschirmaufnahmen." width="100%">

### Animiert und mit Ton

Kürze Videos auf den besten Moment, spiel sie schneller, langsamer oder rückwärts ab. Behalte den Originalton oder nimm
deinen eigenen auf. Die App hält die Größengrenzen von WhatsApp für dich ein.

<br>

<img src="docs/bilder/packs.webp" alt="Ein Tipp, ab in WhatsApp. So viele Packs, wie du willst, schon ab dem ersten Sticker." width="100%">

### Packs

Sortiere deine Sticker in eigene Packs und schick sie mit einem Tipp zu WhatsApp. Du kannst Packs auch mit Freunden
teilen, nach Telegram bringen oder über dein eigenes Google Drive auf allen Geräten gleich halten.

<br>

## Deine Bilder bleiben bei dir

| Kein Konto | Keine Werbung | Kein Tracking | Kein eigener Server |
| :---: | :---: | :---: | :---: |
| Installieren und loslegen | Auch später nicht | Keine Analyse-Dienste | Alles passiert auf dem Handy |

Google Drive ist nur im Spiel, wenn du den Abgleich selbst einschaltest. Alles Weitere steht in der
[Datenschutzerklärung](docs/Datenschutz.md).

<br>

## Installieren

1. Öffne diese Seite auf deinem Android-Handy und tippe auf
   **[App herunterladen](https://github.com/FlorianFriebe/instant-sticker/releases/latest/download/Instant-Sticker.apk)**.
2. Öffne die Datei und tippe auf **Installieren**.
3. Fragt Android nach, erlaube die Installation aus dieser Quelle.

Updates installierst du einfach darüber, deine Sticker bleiben erhalten. Die App läuft ab Android 7.
Mehr dazu in der [ausführlichen Anleitung](docs/Installation.md).

<br>

## Mehr erfahren

| | |
| :--- | :--- |
| **[Alle Funktionen](docs/Funktionen.md)** | Jedes Werkzeug und jede Einstellung erklärt |
| **[Sticker-Magnet und TikTok](docs/Sticker-Magnet.md)** | Kachel einrichten, automatischer Zuschnitt, Routinen |
| **[WhatsApp: Fragen und Antworten](docs/WhatsApp-Sync-FAQ.md)** | Wenn ein Sticker nicht erscheint, Grenzen, Ton |

<details>
<summary><b>Für Entwickler</b></summary>

<br>

React Native mit Expo SDK 58 für die Oberfläche, eigenes Kotlin für alles, was mit Bildern, Videos und WhatsApp zu tun hat.

```bash
npm ci                                      # Abhängigkeiten
npx tsc --noEmit && npx expo lint && npm test   # Prüfungen
cd android && ./gradlew :app:assembleDebug  # App bauen
```

- [Build und Entwicklung](docs/Build-und-Entwicklung.md): lokal bauen, Versionen, Releases, Signatur
- [AGENTS.md](AGENTS.md): Aufbau des Projekts und Regeln für Mitwirkende und KI-Agenten
- [Design-Regeln](docs/Design-Regeln.md), [Entscheidungen](docs/Entscheidungen.md) und [Code-Karte](docs/Code-Karte.md)

</details>

<br>

<div align="center">
<sub>MIT-Lizenz · Instant Sticker ist nicht mit WhatsApp oder Meta verbunden.</sub>
</div>
