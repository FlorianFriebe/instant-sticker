# Instant Sticker Wiki

Willkommen im Wiki von **Instant Sticker** – der schlanken Android-App zum ultraschnellen Erstellen statischer und animierter WhatsApp-Sticker direkt aus Screenshots, Bildschirmaufnahmen und TikTok-Kommentaren.

## Direkt-Download
* **[⬇️ Instant-Sticker.apk (Neuestes Release)](https://github.com/FlorianFriebe/instant-sticker/releases/latest/download/Instant-Sticker.apk)**
* **[Alle Releases ansehen](https://github.com/FlorianFriebe/instant-sticker/releases)**

## Seiten im Wiki
1. **[Installation](Installation)** – APK auf dem Handy (z. B. Samsung Galaxy S25 Ultra) oder via ADB installieren
2. **[Sticker-Fang & TikTok-Workflow](Aufnahme-Pille-und-TikTok)** – Schnellstart-Kachel, nativer Sticker-Fang-Modus für Screenshots & Bildschirmaufnahmen, Auto-Crop & Aufräumen
3. **[WhatsApp-Sync & FAQ](WhatsApp-Sync-FAQ)** – Wie Packs in WhatsApp aktiviert und aktualisiert werden (inkl. Dateigrößen-Limits)
4. **[Build & Entwicklung](Build-und-Entwicklung)** – Lokaler Gradle-Build, Architektur & GitHub Releases

## Aufbau der App
* **Tab „Erstellen“:** „+“ oben links für einen neuen Sticker aus Dateien, als reiner Text-Sticker (ohne Bild) oder aus der Zwischenablage. Teilst du mehrere Bilder oder Videos auf einmal an die App, öffnet das erste im Editor, die anderen warten in der Aufnahmen-Inbox. Schnell-Schalter für den nativen **Sticker-Fang-Modus**, **Aufnahmen-Inbox** (für gefangene Screenshots & Bildschirmaufnahmen) und deine komplette durchscrollbare **In-App Kamera-Roll** mit Filtern (`Alle`, `Screenshots`, `Videos & GIFs`, `Favoriten`).
* **Vollbild-Editor:** Rückgängig und Wiederholen (↶ ↷ oben links, bis zu 50 Schritte), „Mein Stil“ (Stern oben: anwenden, merken oder unter „Stil anpassen …“ festlegen, was dazugehört: Format, Rundung, Kontur, Konturfarbe, Schrift, Textfarbe, Textkontur, Effekt, Filter), 75 %+ Bildfläche mit 2-Finger-Bildzoom bis `5×`, Zuschnitt mit fünf Werkzeugen (Format: `Auto`, `Voll`, `Frei`, `1:1`, `4:5` oder ein eigenes Format wie `3:2`; Drehen um 90° und Spiegeln bei Fotos; Rundung in %, Kontur in px, Farbe mit Hex-Code), Meme-Texte (bis zu 5, frei verschiebbar, Box in Breite und Höhe ziehen, Umbruch automatisch oder mit Enter, pro Text Schrift, Farbe und Kontur in px) und Trimmen für Videos und GIFs: Filmstreifen mit Griffen (lange halten für „Bild für Bild“ mit ‹ ›), Tempo `0,5×` – `2×`, Abspielen als Schleife, Hin und her oder Einmal und „Standbild“ (ein Bild aus Video oder GIF als Sticker ohne Bewegung, danach auch freistellbar).
* **Look:** Filter `Original`, `S/W`, `Sepia`, `Warm`, `Blass`, `Kräftig` und unter „Licht“ Helligkeit, Kontrast und Sättigung (je −50 bis +50). Wirkt nur aufs Bild, nicht auf Rahmen, Texte oder Gemaltes. Die Vorschau im Editor zeigt den Look ab Android 12, der fertige Sticker immer.
* **Text, Stift und Sticker** (ein Tab „Text“ mit drei Unter-Tabs): `Stift` mit Farbe und Dicke (letzte Linie oder alle wieder weg) und `Sticker`: Suche über alle rund 1.900 Emojis mit deutschen Wörtern („katze“, „herz rot“, Umlaute egal), Kategorien und „Zuletzt“; jedes Emoji ist eine eigene Ebene, frei verschieben, drehen und größer machen (zählen zu den 5 Texten). Die Namen stammen aus Unicode CLDR über emojibase-data (MIT), gezeichnet wird mit der Emoji-Schrift des Handys.
* **Text-Effekte:** unter Text → „Effekt“ `Einblenden`, `Wackeln`, `Pulsieren` oder `Wort für Wort`. Ein Foto mit Effekt wird ein animierter Sticker (2 Sekunden Schleife) und kommt in ein Pack für animierte Sticker.
* **Mehrere auf einmal:** in der Galerie lange drücken und ohne abzusetzen über weitere wischen (oder sie antippen), dann „Weiter“: der erste öffnet sich im Editor, die anderen warten oben unter „neu“. Geht auch mit „Aus Dateien“ und beim Teilen aus anderen Apps.
* **Telegram:** Pack teilen → „Telegram“ legt in Telegram ein eigenes Sticker-Pack an (Telegrams Import). Animierte Sticker kommen dort als Standbild an, weil Telegram keine animierten WebP übernimmt.
* **Sticker-Fang-Regeln** (Einstellungen): `Express-Fang` macht aus jedem Screenshot sofort einen Sticker im Pack „Sticker-Fang“ (Mitteilung mit Bearbeiten und Rückgängig). `Nur bestimmte Apps` fängt nur Screenshots der gewählten Apps; die App steht im Dateinamen (Samsung, Xiaomi). Screenshots aus Reels, Shorts und TikTok-Videos bekommen beim Auto-Zuschnitt einen Ausschnitt ohne Knöpfe und Bildunterschrift.
* **Freistellen:** Hintergrund entfernen auf dem Handy, wahlweise `Auto`, `Auto + Pinsel` (danach mit Behalten/Entfernen korrigieren) oder `Selbst` (Motiv von Hand malen). Kontur ums Motiv in px mit eigener Farbe; der entfernte Hintergrund bleibt im Editor leicht sichtbar (Deckkraft und Farbe einstellbar), im Sticker ist er durchsichtig. Bei Videos und GIFs: ein Schalter, dann wird beim Speichern jedes Bild einzeln freigestellt (dauert etwas länger).
* **Große Vorschau:** Zeigt das gerenderte `512×512`-Ergebnis vor dem Speichern – mit 1 Tipp zurück zum Nachjustieren.
* **Tab „Packs“:** Suche über alle Sticker (Lupe: Emoji-Wörter wie „müde“, Emojis oder Pack-Namen), Pack-Kartenliste mit Live-WhatsApp-Status und Detailseite (3er-Sticker-Grid, Umbenennen, eigenes Pack-Icon wählen, Löschen, Sync).
