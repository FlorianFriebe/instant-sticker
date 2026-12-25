# Sticker-Magnet & TikTok-Workflow

Der **Sticker-Magnet-Modus** verzichtet komplett auf nervige Android-*„Eine App wird aufgezeichnet“*-Freigaben und arbeitet stattdessen direkt mit deinen **nativen Samsung-Funktionen** (Screenshot-Tasten / Wischgeste und nativer Bildschirmrekorder in der Schnellstartleiste).

## 1. Schnellstart-Kachel in 1 Tipp einrichten
1. Öffne **Instant Sticker** → Tab **Erstellen**.
2. Tippe oben rechts auf das **Einstellungen-Symbol** (`Sliders`).
3. Tippe auf **„Sticker-Magnet in Schnellstartleiste legen“** und bestätige das Android-Systemfenster mit **Hinzufügen**.

---

## 2. So funktioniert der Sticker-Magnet-Modus
1. **Einschalten:** Ziehe die Statusleiste runter und tippe auf **„Sticker-Magnet“** (Kachel leuchtet aktiv) – oder tippe direkt in der App auf die Karte **Sticker-Magnet**.
2. **Nativ aufnehmen:** Mache in TikTok oder jeder anderen App einfach wie gewohnt deine **Screenshots** (Power + Leiser) oder kurze **Bildschirmaufnahmen** über die native Samsung-Kachel.
   * **Kein Kamera-Chaos:** Normale Fotos aus deiner Kamera (`DCIM/Camera`) werden bewusst ignoriert – es werden nur Screenshots und Bildschirmaufnahmen gefangen.
3. **Direkt zuschneiden oder sammeln:**
   * **Standard (Benachrichtigung + Inbox):** Zu jedem neuen Screenshot / Clip erscheint eine kurze Mitteilung (*„Screenshot als Sticker?“*) mit Vorschau und einem Knopf: **Sticker erstellen** öffnet den Editor. Wischst du sie weg, wartet die Aufnahme in deiner **Aufnahmen-Inbox** oben im Tab **Erstellen**. So kannst du in TikTok erst in Ruhe mehrere Memes sammeln.
   * **Optional „Sofort automatisch öffnen“:** In den App-Einstellungen (`Sliders`) kannst du aktivieren, dass neue Screenshots/Aufnahmen sofort im Editor aufgehen.
4. **Ausschalten:** Der Modus bleibt aktiv, bis du die Kachel **„Sticker-Magnet“** (oder die Benachrichtigung → *Beenden*) wieder ausschaltest.

### Per Routine oder Automation schalten
Instant Sticker hat zwei App-Verknüpfungen: **„Sticker-Magnet an“** und **„Sticker-Magnet aus“**. Sie schalten nur den Sticker-Magnet, die App selbst geht dabei nicht auf; ein kurzer Hinweis unten zeigt, was passiert ist.
* **Samsung „Modi und Routinen“:** Routine anlegen → bei **Dann** *Aktion hinzufügen* → **Apps** → **App-Aktion** → Instant Sticker → **Sticker-Magnet an**. Samsung schaltet App-Aktionen am Ende einer Routine nicht von selbst zurück: Lege dafür bei *Wenn Routine endet* (oder in einer zweiten Routine) **Sticker-Magnet aus** an.
* **Tasker, Good Lock & Co.:** Dort die App-Verknüpfung (*Shortcut*) von Instant Sticker wählen.
* **Langes Drücken auf das App-Symbol** zeigt beide Verknüpfungen ebenfalls; du kannst sie auch auf den Startbildschirm ziehen.
* Fehlt der App noch der Fotozugriff, startet der Sticker-Magnet nicht. Stattdessen kommt eine Mitteilung; tippe darauf und schalte den Sticker-Magnet einmal in der App ein, um den Zugriff zu erlauben.

---

## 3. Automatische TikTok-Erkennung & Original aufräumen
* **Smart Auto-Crop (`SmartCropDetector`):** Öffnest du einen TikTok-Kommentar-Screenshot oder eine Bildschirmaufnahme im Editor, erkennt Instant Sticker automatisch das Sticker-Vorschaufenster (im Hell- wie im Dunkelmodus) und setzt den Zuschnitt-Rahmen passend. Über **`Auto`** kannst du die Erkennung jederzeit neu auslösen. Ist das Ergebnis fast quadratisch (z. B. ein GIF mit 480 × 498 px oder ein Vorschaufenster, das ein paar Pixel zu breit erkannt wurde), wird es auf genau 1:1 gebracht, damit der Sticker links und rechts keinen leeren Rand hat.
* **Bewegung erkennen:** Bei Bildschirmaufnahmen vergleicht die App 10 Bilder der Aufnahme. Der Bereich, der sich bewegt, ist das GIF; der Rahmen wächst dann bis zum ruhigen Hintergrund, damit eine stehende Überschrift über dem GIF mit drin ist. Bewegt sich nichts oder der ganze Bildschirm, greift die TikTok-Erkennung.
* **Tippe aufs GIF:** Im Tab Zuschnitt einmal kurz auf das GIF oder Bild tippen: die App sucht den Rahmen um diese Stelle und setzt ihn. Danach wie gewohnt von Hand nachziehen. Findet sie nichts, steht kurz „Kein Rahmen gefunden“ auf dem Bild.
* **Start und Ende erkennen:** Bei Bildschirmaufnahmen vergleicht die App in den ersten 12 Sekunden jedes Bild (30 pro Sekunde) mit den späteren, sucht so, wo sich das GIF wiederholt, und setzt Start und Ende auf genau eine saubere Schleife, auch in GIF-Dateien, die mehrere Durchläufe hintereinander enthalten (im Trimmen-Tab ist „1 Durchlauf“ dann markiert; ein Tipp darauf zeigt alle Durchläufe, „Naht prüfen“ das letzte und erste Bild nebeneinander). Abschaltbar in den Einstellungen unter **Editor**, standardmäßig an.
* **Präziser Zoom:** Mit **2-Finger-Zoom (bis `5×`)** zoomst du kleine Ausschnitte groß heran, ein Doppeltipp zeigt wieder das ganze Bild.
* **Original optional löschen:** Direkt nach dem Speichern des Stickers erscheint in der Bestätigung optional der Button **„Original aus Galerie löschen“**, um den Screenshot bei Bedarf mit 1 Tipp sauber über Android zu entfernen.
