# Google Play Store – Checkliste und Texte

Alles, was für die Veröffentlichung in der Google Play Console gebraucht wird. Texte zum Kopieren,
Antworten für die Formulare und was noch fehlt.

## 1. Was noch von dir kommt

- [ ] Google-Play-Entwicklerkonto (einmalig 25 USD), Identität bestätigen
- [ ] In `docs/Datenschutz.md` Name und Kontakt-E-Mail eintragen (Platzhalter oben)
- [ ] Screenshots vom Handy (siehe Abschnitt 4)
- [ ] Kurzes Video für die Prüfung des Vordergrund-Dienstes (siehe Abschnitt 6)
- [ ] Neue Privat-Konten: Google verlangt einen **geschlossenen Test mit mindestens 12 Testern über
      14 Tage**, bevor die App öffentlich erscheinen darf

## 2. App-Bundle hochladen

Jedes Release auf GitHub enthält `Instant-Sticker.aab`. Diese Datei in der Play Console unter
**Testen → Geschlossener Test → Neuen Release erstellen** hochladen. `versionCode` zählt automatisch hoch
(siehe [Build & Entwicklung](Build-und-Entwicklung)).

**Play App Signing:** Beim ersten Upload „Eigenen App-Signaturschlüssel verwenden“ wählen und den
vorhandenen Release-Schlüssel hochladen (Anleitung in der Play Console, Tool `pepk`). Dann bleiben die
APKs von GitHub und die Play-Store-Version updatefähig zueinander.

## 3. Store-Eintrag

**App-Name** (max. 30 Zeichen): `Instant Sticker`

Nicht „WhatsApp“ in Name oder Icon verwenden, das ist eine fremde Marke. Im Text ist „für WhatsApp“
als Beschreibung erlaubt.

**Kurzbeschreibung** (max. 80 Zeichen):

> Sticker für WhatsApp aus Screenshots, Videos und GIFs – in Sekunden, ohne Werbung.

**Vollständige Beschreibung** (max. 4000 Zeichen):

> Mach aus allem, was du auf dem Handy siehst, in Sekunden einen Sticker für WhatsApp.
>
> **Sticker-Magnet:** Schalte ihn in den Schnelleinstellungen ein und mach ganz normale Screenshots oder
> Bildschirmaufnahmen. Jede neue Aufnahme wartet sofort auf der Startseite, mit einem Tipp bist du im Editor.
>
> **Statisch und animiert:** Bilder, GIFs, Videos und Bildschirmaufnahmen werden zu 512×512-Stickern,
> animiert bis 10 Sekunden.
>
> **Mit Ton:** Sticker können den Originalton oder deine eigene Aufnahme abspielen.
>
> **Editor:** Zuschneiden mit festen Formaten, Ecken abrunden, Kontur, bis zu 10 Texte und Sticker mit eigener
> Schrift, Farbe und Kontur, Motiv freistellen, Videos trimmen und schneller oder langsamer machen.
>
> **Packs:** So viele Packs, wie du willst, mit eigenem Pack-Symbol. Schon ab dem ersten Sticker zu
> WhatsApp hinzufügen. Packs und Sticker mit Freunden teilen.
>
> **Privat:** Kein Konto, keine Werbung, kein Tracking. Deine Bilder bleiben auf deinem Handy.
>
> Instant Sticker ist nicht mit WhatsApp oder Meta verbunden.

**Kategorie:** Kommunikation · **Tags:** Sticker, WhatsApp-Sticker, GIF · **Inhalte:** für alle

**Datenschutzerklärung (URL):**
`https://github.com/FlorianFriebe/instant-sticker/wiki/Datenschutz`

## 4. Grafiken

| Grafik | Größe | Stand |
| :--- | :--- | :--- |
| App-Icon | 512 × 512 PNG | aus `assets/icon.png` exportieren |
| Feature-Grafik | 1024 × 500 PNG/JPG | fehlt |
| Handy-Screenshots | 2–8 Stück, 9:16, mind. 1080 px breit | fehlen |

Vorschlag für die Screenshots: Erstellen-Tab mit Aufnahmen, Editor Zuschnitt, Editor Text, Pack-Detail,
„Zu WhatsApp hinzufügen“, Sticker-Magnet-Kachel in den Schnelleinstellungen.

## 5. Formular „Datensicherheit“

| Frage | Antwort |
| :--- | :--- |
| Erhebt oder teilt die App Nutzerdaten? | **Nein.** Alles bleibt auf dem Gerät. |
| Fotos und Videos | werden nur auf dem Gerät verarbeitet, nicht übertragen → nicht angeben |
| Absturzprotokolle | bleiben auf dem Gerät; nur nach Tipp vom Nutzer über das Teilen-Menü versendet (nutzerinitiiert, daher keine Erhebung) |
| Verschlüsselung bei Übertragung | entfällt, keine Übertragung |
| Kann der Nutzer Daten löschen lassen? | Ja: in der App löschen oder App deinstallieren |

Hinweis: Der Update-Hinweis von GitHub (`src/app/useUpdateCheck.ts`) fragt nicht, wenn der Play Store
die App installiert hat (`getAppVersion().fromStore`); Play-Installationen bekommen Updates nur über Play.

Hinweis: Das ML-Kit-Modell zum Freistellen kommt über die Google-Play-Dienste; Google ML Kit
(on-device) sendet laut Google keine Bilder. Vor dem Absenden den aktuellen Stand der
[ML-Kit-Datenoffenlegung](https://developers.google.com/ml-kit/android-data-disclosure) prüfen.

## 6. Berechtigungen begründen

**Vordergrund-Dienst `specialUse` (Sticker-Magnet)** – Play Console → App-Inhalte → Vordergrunddienste:

> Der Dienst läuft nur, wenn der Nutzer „Sticker-Magnet“ selbst einschaltet (Kachel in den Schnelleinstellungen, Schalter
> in der App oder Widget). Nach einem Neustart des Handys oder einem App-Update läuft er weiter, wenn er vorher
> an war; „Beenden“ schaltet ihn dauerhaft aus. Er zeigt dabei eine dauerhafte Mitteilung mit „Beenden“. Er beobachtet die
> Mediathek auf neue Screenshots und Bildschirmaufnahmen des Nutzers, damit diese sofort als Sticker
> bearbeitet werden können. Ohne laufenden Dienst würde Android die Beobachtung im Hintergrund beenden.
> Es werden keine Daten übertragen.

Dazu ein Video (30–60 s): Kachel einschalten → Screenshot machen → Mitteilung erscheint → Tippen öffnet
den Editor → „Beenden“ in der Mitteilung.

**Vordergrund-Dienst `shortService` (Export)** – `StickerExportService` läuft nur, während ein bewegter
Sticker gespeichert wird (höchstens etwa 3 Minuten), mit Mitteilung und „Abbrechen“. Der Typ
`shortService` braucht keine eigene Begründung in der Play Console.

**Fotos und Videos (`READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`)** – App-Inhalte → Berechtigungen für Fotos
und Videos:

> Kernfunktion der App ist es, Bilder, Screenshots und Videos des Nutzers zu Stickern zu machen. Die App
> zeigt dafür eine eigene Galerie mit Filtern (Screenshots, Videos & GIFs, Favoriten) und erkennt bei
> eingeschaltetem Sticker-Magnet neue Screenshots automatisch. Der System-Fotoauswahldialog kann neue
> Aufnahmen nicht im Hintergrund erkennen.

**Mikrofon (`RECORD_AUDIO`)**: optional, wird erst beim ersten Tippen oder Halten des Aufnahme-Knopfs im Tab „Ton“
bzw. „Trimmen“ abgefragt. Die Aufnahme wird nur als Ton des Stickers gespeichert und nicht übertragen.
Im Formular zur Datensicherheit: Audio wird nicht erhoben (bleibt auf dem Gerät).

**Über anderen Apps einblenden (`SYSTEM_ALERT_WINDOW`)**: optional, nur für „Sofort im Editor öffnen“.
Keine eigene Erklärung nötig, die Beschreibung oben reicht.

## 7. Inhaltsbewertung und Zielgruppe

- Fragebogen zur Altersfreigabe: keine Gewalt, keine Glücksspiele; **Ja** bei „Nutzer können Inhalte
  teilen“ (Sticker werden geteilt) → voraussichtlich USK 0 / PEGI 3
- Zielgruppe: 13 Jahre und älter
- Werbung: **Nein** · App-Zugriff: keine Anmeldung nötig
