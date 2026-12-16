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

| Screen | Bild | Stand | Issue |
| --- | --- | --- | --- |
| Editor › Text | `text.jpg` | T2, 16.12. | #272 |
| Editor › Ebenen-Leiste | `ebenen-leiste.jpg` | gebaut (main 42cf64a) | – |
| Editor › Ebenen-Karte (lange drücken) | `ebenen-karte.jpg` | C4, Namensfeld weiß | #286 |
| Editor › Zuschnitt | `zuschnitt.jpg` | Z2, 16.12. | #273–#277 |
| Editor › Stift | `stift.jpg` | S6, 16.12. | #278 |
| Editor › Sticker | `sticker.jpg` | K1, 16.12. | #279, #280 |
| Editor › Look › Filter | `look-filter.jpg` | L1, 16.12. | #281 |
| Editor › Look › Licht | `look-licht.jpg` | L4, 16.12. | #281 |
| Editor › Freistellen › Auswahl | `freistellen-auswahl.jpg` | F1, 16.12. | #282 |
| Editor › Freistellen › Rand | `freistellen-rand.jpg` | F4, 16.12. | #282 |
| Editor › Video-Freistellen | `video-freistellen.jpg` | F1, 16.12. | #283 |
| Editor › Trimmen › Tempo | `trimmen-tempo.jpg` | R2 + Längen-Leiste | #284 |
| Editor › Trimmen › Frames | `trimmen-frames.jpg` | R2 + Frames in der Zeitleiste | #284 |
| Editor › Trimmen › Abspielen | `trimmen-abspielen.jpg` | R2, 16.12. | #284 |
| Packs › Liste | `packs-liste.jpg` | P1 (Umschalter-Fix) | #285 |
| Packs › Alle Sticker › Doppelte | `bibliothek-doppelte.jpg` | C + Hinweis „orange bleibt“ | #286 |
| Einstellungen › Editor | `export-qualitaet.jpg` | gebaut (main 42cf64a) | – |
