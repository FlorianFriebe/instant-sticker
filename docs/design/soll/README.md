# Soll-Stand: so sollen die Screens am Ende aussehen

Ein Bild je Screen, immer der **neueste** Entscheidungsstand. Kommt eine neue Entscheidung, wird das Bild hier
ersetzt (gleicher Dateiname) und die Tabelle angepasst. Ältere Entwürfe in `docs/design/welle-05/` und
anderen Runden-Ordnern sind dann überholt; bei Widerspruch gilt dieser Ordner.

Regeln:
- Jedes Bild ist auf dem echten App-Stand gezeichnet (`tools/design-ref/`), nur der neue Teil ist neu.
  Orange Notizen im Bild gehören nicht zur App.
- Was die App schon kann und was dazugekommen ist, bleibt erhalten und bekommt denselben Stil,
  auch wenn es im Bild nicht eigens beschriftet ist.
- Das Issue zählt jedes sichtbare Teil als Liste auf. Das Bild zeigt nur den Zielzustand; was nur im Bild steht,
  geht beim Bauen leicht verloren.

Bildgröße 780 × 1590 px = 390 × 795 dp bei Faktor 2 (Floris Handy), helles Design.
Tablet-Bilder: 1600 × 2560 px (hoch, 800 × 1280 dp) und 2560 × 1600 px (quer), Faktor 2.

| Screen | Bild | Stand | Issue |
| --- | --- | --- | --- |
| Editor › Text | `text.jpg` | T2, 16.12. | #272 |
| Editor › Ebenen-Leiste | `ebenen-leiste.jpg` | gebaut (main 42cf64a) | – |
| Editor › Ebenen-Karte (lange drücken) | `ebenen-karte.jpg` | C4, Namensfeld weiß | #286 |
| Editor › Zuschnitt | `zuschnitt.jpg` | K1 + EA-1 + Hinweis HA, 17.12. | #298, #299 |
| Editor › Zuschnitt › Verhältnis lange drücken | `zuschnitt-verhaeltnis-lang.jpg` | 17.12. | #299 |
| Editor › Zuschnitt › Zoom | `zuschnitt-zoom.jpg` | 17.12. | #301 |
| Editor › Zuschnitt › Motiv (Erklärung) | `zuschnitt-motiv-erklaert.jpg` | 17.12. | #300 |
| Editor › Zuschnitt › Ecken füllen | `zuschnitt-ecken-erkannt.jpg`, `zuschnitt-ecken.jpg`, `zuschnitt-ecken-farbe.jpg`, `zuschnitt-ecken-vorher.jpg`, `zuschnitt-ecken-fertig.jpg`, `zuschnitt-ecken-erklaert.jpg`, `zuschnitt-ecken-vergleich.jpg` | A + Verlauf + Pipette, 17.12. abends | #316 (überholt #302) |
| Editor › Zuschnitt › Hilfe (ohne Vorschau) | `zuschnitt-hilfe.jpg` | 17.12. abends | #314 |
| Editor › Zuschnitt › Rundung / Kontur (Rahmen fest) | `zuschnitt-fest-rundung.jpg`, `zuschnitt-fest-kontur.jpg` | 17.12. abends | #314 |
| Editor › Zuschnitt › Größen-Pille | `zuschnitt-pille.jpg` | A, 17.12. abends | #315 |
| Editor › Zuschnitt › Lupe | `zuschnitt-lupe.jpg` | Doppeltipp und halten, 17.12. | #305 |
| Editor › Zuschnitt › Drehen | `drehen.jpg` | Winkel doppelt, Horizont-Linie ziehen, 17.12. | #334, #335 |
| Editor › Zuschnitt › Kontur | `kontur.jpg` | OA, 17.12. | #304 |
| Editor › Stift | `stift.jpg` | S6, 16.12. | #278 |
| Editor › Stift › glatte Linien | `stift-glatt.jpg` | A, 17.12. abends | #317 |
| Editor › Stift › Formen bleiben Formen | `stift-form.jpg` | A, 17.12. abends | #319 |
| Editor › Sticker | `sticker.jpg` | K1, 16.12. | #279, #280 |
| Editor › Look › Filter | `look-filter.jpg` | L1, 16.12. | #281 |
| Editor › Look › Licht | `look-licht.jpg` | L4, 16.12. | #281 |
| Editor › Freistellen › Auswahl | `freistellen-auswahl.jpg` | F1, 16.12. | #282 |
| Editor › Freistellen › Rand | `freistellen-rand.jpg` | F4, 16.12. | #282 |
| Editor › Video-Freistellen | `video-freistellen.jpg` | F1, 16.12. | #283 |
| Editor › Trimmen › Tempo | `trimmen-tempo.jpg` | R2 + Längen-Leiste | #284 |
| Editor › Trimmen › Frames | `trimmen-frames.jpg` | R2 + Frames in der Zeitleiste | #284 |
| Editor › Trimmen › Abspielen | `trimmen-abspielen.jpg` | A (eine Reihe, Wort links), 17.12. abends | #320 (überholt #284) |
| Packs › Liste | `packs-liste.jpg` | P1 (Umschalter-Fix) | #285 |
| Packs › Alle Sticker › Doppelte | `bibliothek-doppelte.jpg` | C + Hinweis „orange bleibt“ | #286 |
| Einstellungen › Editor | `export-qualitaet.jpg` | gebaut (main 42cf64a) | – |
| Einstellungen › Start | `einstellungen.jpg` | A, 17.12. abends (Reihe „Töne“ erst später) | #323 |
| Einstellungen › Schneller zum Sticker | `einstellungen-profi-tipps.jpg` | A, 17.12. abends | #324 |
| Tablet hoch › Zuschnitt | `tablet-hoch-zuschnitt-1.jpg`, `tablet-hoch-zuschnitt-2.jpg` | 17.12. abends | #336, #337 |
| Tablet hoch › Text / Stift / Sticker / Look / Freistellen | `tablet-hoch-text.jpg`, `tablet-hoch-stift.jpg`, `tablet-hoch-sticker.jpg`, `tablet-hoch-look.jpg`, `tablet-hoch-freistellen.jpg` | 17.12. abends | #336, #337 |
| Tablet quer › Zuschnitt | `tablet-quer-zuschnitt-1.jpg`, `tablet-quer-zuschnitt-2.jpg` | 17.12. abends | #336, #337 |
| Tablet quer › Text / Stift / Sticker / Look / Freistellen | `tablet-quer-text.jpg`, `tablet-quer-stift.jpg`, `tablet-quer-sticker.jpg`, `tablet-quer-look.jpg`, `tablet-quer-freistellen.jpg` | 17.12. abends | #336, #337 |
| Editor › Trimmen mit Ton (Video) | `trimmen-ton.jpg` | X1, Reihe Aus · Original · Datei · Aufnahme · ⋯, 17.12. spät | #344 |
| Editor › Trimmen › Mikro halten / festgestellt | `trimmen-ton-halten.jpg`, `trimmen-ton-festgestellt.jpg` | X2, X3 (wie WhatsApp), 17.12. spät | #345 |
| Editor › Trimmen › Aufnahme fertig | `trimmen-ton-aufnahme-fertig.jpg` | X4, Mini-Player A, 17.12. spät | #345 |
| Editor › Ton (Standbild) | `standbild-ton.jpg`, `standbild-ton-aufnahme.jpg`, `standbild-ton-kuerzen.jpg`, `standbild-ton-geloescht.jpg` | U1–U4, 17.12. spät | #346 |
| Editor › Ton › ⋯ Ton-Einstellungen | `ton-einstellungen-p1.jpg`, `ton-einstellungen-p2.jpg`, `ton-einstellungen-p3.jpg` | **noch offen** (P1/P2/P3 zur Wahl) | #347 |
| Packs › Sticker mit Ton (Punkt) | `pack-ton-punkt.jpg` | A, 17.12. spät | #348 |
| Packs › Großansicht › Ton abspielen | `grossansicht-ton.jpg` | A, 17.12. spät | #348 |
| Teilen › Video mit Ton / Telegram ohne Ton | `teilen-video-mit-ton.jpg`, `teilen-telegram-ohne-ton.jpg` | A, 17.12. spät | #349 |
| Einstellungen › Sticker-Magnet › Ton übernehmen | `magnet-ton.jpg` | A, Standard an, 17.12. spät | #350 |
| Hinweis › WhatsApp zu alt für Töne | `hinweis-whatsapp-alt.jpg` | A, 17.12. spät | #351 |
| Weiter › Wohin damit? | `ablauf-pack.jpg` | A, 25.12. | #426 |
| Weiter › Pack ist voll / Sticker ersetzen | `ablauf-pack-voll.jpg`, `ablauf-ersetzen.jpg` | A, 25.12. | #426 |
| Weiter › Wird erstellt (Punktmatrix) | `ablauf-laden-anfang.jpg`, `ablauf-laden.jpg`, `ablauf-laden-schluss.jpg` | A, Welle rein und raus, 25.12. | #426 |
| Weiter › Gespeichert / In WhatsApp aktuell | `ablauf-gespeichert.jpg`, `ablauf-whatsapp-aktuell.jpg` | A, 25.12. | #426 |
| Weiter › Zum Pack | `ablauf-zum-pack.jpg` | A, Sticker fliegt ins Raster, 25.12. | #427 |
| Packs › Hinweis nach dem Löschen | `hinweis-geloescht.jpg` | B, untere Leiste, 25.12. | #425 |
| Packs › Mülleimer als Kachel / Zeile | `packs-muelleimer-kachel.jpg`, `packs-muelleimer-zeile.jpg` | A, 25.12. | #424 |
