# Sticker-Fang & TikTok-Workflow

Der **Sticker-Fang-Modus** verzichtet komplett auf nervige Android-*„Eine App wird aufgezeichnet“*-Freigaben und arbeitet stattdessen direkt mit deinen **nativen Samsung-Funktionen** (Screenshot-Tasten / Wischgeste und nativer Bildschirmrekorder in der Schnellstartleiste).

## 1. Schnellstart-Kachel in 1 Tipp einrichten
1. Öffne **Instant Sticker** → Tab **Erstellen**.
2. Tippe oben rechts auf das **Einstellungen-Symbol** (`Sliders`).
3. Tippe auf **„Sticker-Fang in Schnellstartleiste legen“** und bestätige das Android-Systemfenster mit **Hinzufügen**.

---

## 2. So funktioniert der Sticker-Fang-Modus
1. **Einschalten:** Ziehe die Statusleiste runter und tippe auf **„Sticker-Fang“** (Kachel leuchtet aktiv) – oder tippe direkt in der App auf die Karte **Sticker-Fang**.
2. **Nativ aufnehmen:** Mache in TikTok oder jeder anderen App einfach wie gewohnt deine **Screenshots** (Power + Leiser) oder kurze **Bildschirmaufnahmen** über die native Samsung-Kachel.
   * **Kein Kamera-Chaos:** Normale Fotos aus deiner Kamera (`DCIM/Camera`) werden bewusst ignoriert – es werden nur Screenshots und Bildschirmaufnahmen gefangen.
3. **Direkt zuschneiden oder sammeln:**
   * **Standard (Benachrichtigung + Inbox):** Zu jedem neuen Screenshot / Clip erscheint eine kurze Mitteilung (*„Screenshot als Sticker?“*) mit Vorschau und einem Knopf: **Sticker erstellen** öffnet den Editor. Wischst du sie weg, wartet die Aufnahme in deiner **Aufnahmen-Inbox** oben im Tab **Erstellen**. So kannst du in TikTok erst in Ruhe mehrere Memes sammeln.
   * **Optional „Sofort automatisch öffnen“:** In den App-Einstellungen (`Sliders`) kannst du aktivieren, dass neue Screenshots/Aufnahmen sofort im Editor aufgehen.
4. **Ausschalten:** Der Modus bleibt aktiv, bis du die Kachel **„Sticker-Fang“** (oder die Benachrichtigung → *Beenden*) wieder ausschaltest.

### Per Routine oder Automation schalten
Instant Sticker hat zwei App-Verknüpfungen: **„Sticker-Fang an“** und **„Sticker-Fang aus“**. Sie schalten nur den Sticker-Fang, die App selbst geht dabei nicht auf; ein kurzer Hinweis unten zeigt, was passiert ist.
* **Samsung „Modi und Routinen“:** Routine anlegen → bei **Dann** *Aktion hinzufügen* → **Apps** → **App-Aktion** → Instant Sticker → **Sticker-Fang an**. Samsung schaltet App-Aktionen am Ende einer Routine nicht von selbst zurück: Lege dafür bei *Wenn Routine endet* (oder in einer zweiten Routine) **Sticker-Fang aus** an.
* **Tasker, Good Lock & Co.:** Dort die App-Verknüpfung (*Shortcut*) von Instant Sticker wählen.
* **Langes Drücken auf das App-Symbol** zeigt beide Verknüpfungen ebenfalls; du kannst sie auch auf den Startbildschirm ziehen.
* Fehlt der App noch der Fotozugriff, startet der Sticker-Fang nicht. Stattdessen kommt eine Mitteilung; tippe darauf und schalte den Sticker-Fang einmal in der App ein, um den Zugriff zu erlauben.

---

## 3. Automatische TikTok-Erkennung & Original aufräumen
* **Smart Auto-Crop (`SmartCropDetector`):** Öffnest du einen TikTok-Kommentar-Screenshot oder eine Bildschirmaufnahme im Editor, erkennt Instant Sticker automatisch das Sticker-Vorschaufenster (im Hell- wie im Dunkelmodus) und setzt den Zuschnitt-Rahmen passend. Über **`Auto`** kannst du die Erkennung jederzeit neu auslösen. Ist das Ergebnis fast quadratisch (z. B. ein GIF mit 480 × 498 px oder ein Vorschaufenster, das ein paar Pixel zu breit erkannt wurde), wird es auf genau 1:1 gebracht, damit der Sticker links und rechts keinen leeren Rand hat.
* **Bewegung erkennen:** Bei Bildschirmaufnahmen vergleicht die App 10 Bilder der Aufnahme. Der Bereich, der sich bewegt, ist das GIF; der Rahmen wächst dann bis zum ruhigen Hintergrund, damit eine stehende Überschrift über dem GIF mit drin ist. Bewegt sich nichts oder der ganze Bildschirm, greift die TikTok-Erkennung.
* **Tippe aufs GIF:** Im Tab Zuschnitt einmal kurz auf das GIF oder Bild tippen: die App sucht den Rahmen um diese Stelle und setzt ihn. Danach wie gewohnt von Hand nachziehen. Findet sie nichts, steht kurz „Kein Rahmen gefunden“ auf dem Bild.
* **Start und Ende erkennen:** Bei Bildschirmaufnahmen sucht die App, wo sich das GIF wiederholt, und setzt Start und Ende auf genau eine saubere Schleife (im Trimmen-Tab steht dann „Auto · 1 Schleife“). Abschaltbar in den Einstellungen unter **Editor**, standardmäßig an.
* **Präziser Zoom:** Mit **2-Finger-Zoom (bis `5×`)** oder dem **`Ran`**-Button oben rechts im Bild zoomst du kleine Ausschnitte blitzschnell groß heran.
* **Original optional löschen:** Direkt nach dem Speichern des Stickers erscheint in der Bestätigung optional der Button **„Original aus Galerie löschen“**, um den Screenshot bei Bedarf mit 1 Tipp sauber über Android zu entfernen.
