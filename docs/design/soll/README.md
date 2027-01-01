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

**Schrift auf Orange ist dunkel** (Paket 4, 26.12., Bild `schrift-auf-orange.jpg`). Das gilt auch dort, wo ein älteres Bild
unten noch weiße Schrift auf Orange zeigt.

**Kopf und untere Leiste** sehen überall so aus wie in `kopf-und-leiste.jpg` (26.12.), auch wo ein älteres Bild noch
gläserne Knöpfe oder andere Symbole zeigt.

**Icons** haben überall die Machart aus `icons.jpg` (31.12.): gleich dicke Linie, gefüllt nur im Kopf, am offenen Tab und
wo etwas an ist. Das gilt auch dort, wo ein älteres Bild unten noch andere Icons zeigt.

Bildgröße 780 × 1590 px = 390 × 795 dp bei Faktor 2 (Floris Handy), helles Design.
Tablet-Bilder: 1600 × 2560 px (hoch, 800 × 1280 dp) und 2560 × 1600 px (quer), Faktor 2.

| Screen | Bild | Stand | Issue |
| --- | --- | --- | --- |
| Alle Screens › Schrift auf Orange, „Löschen“ in der dunklen Leiste | `schrift-auf-orange.jpg` | A „dunkle Schrift“, 26.12. | – |
| Kopf, untere Leiste und Kante beim Scrollen (Erstellen, Packs) | `kopf-und-leiste.jpg` | Weiße Knöpfe mit orangen Symbolen, Plus schlank und rund, in der Leiste nur der offene Tab gefüllt, 31.12. | #469 |
| Alle Icons in der App | `icons.jpg`, Beispiele `icons-pack.jpg`, `icons-editor.jpg`, `icons-einstellungen.jpg` | B Linie, offen = gefüllt; Plus P2; Magnet M1, 31.12. | #469 |
| Widgets, Kachel, Benachrichtigung, App-Icon lange drücken › Icons | `icons-android.jpg` | Folgt B, P2, M1, 31.12. | #469 |
| Alle Screens › Farbe wählen (Orange, Pink, Nachtblau, Waldgrün, Graphit) | `farbwelten.jpg` | Ton in Ton (Orange mit neutralem Grau), offener Tab genau in der Farbe, 31.12. | – |
| Widget anpassen › Farbe, alle Widgets in den Farben | `widget-farben.jpg` | Jedes Widget einzeln, Start „Wie die App“, 31.12. | – |
| Editor › Text | `text.jpg` | T2, 16.12. | #272 |
| Editor › Ebenen-Leiste | `ebenen-leiste.jpg` | gebaut (main 42cf64a) | – |
| Editor › Ebenen-Karte (lange drücken) | `ebenen-karte.jpg` | C4, Namensfeld weiß | #286 |
| Editor › Zuschnitt | `zuschnitt.jpg` | K1 + EA-1 + Hinweis HA, 17.12. | #298, #299 |
| Editor › Zuschnitt › Verhältnis lange drücken | `zuschnitt-verhaeltnis-lang.jpg` | 17.12. | #299 |
| Editor › Zuschnitt › Zoom | `zuschnitt-zoom.jpg` | 17.12. | #301 |
| Editor › Zuschnitt › weitere Treffer | `zuschnitt-treffer.jpg` | A, 30.12. | #462 |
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
| Editor › Freistellen › Motiv | `freistellen-motiv.jpg` (vorher), `freistellen-motiv-fertig.jpg`, `freistellen-stift.jpg` | A „Antippen“ + „Punkte“, 25.12.; Malen ohne Lupe, „Beides“, 26.12. | – (überholt #282) |
| Editor › Freistellen › Rand | `freistellen-rand.jpg` | 25.12. | – (überholt #282) |
| Editor › Video-Freistellen | `video-freistellen.jpg` | wie Foto, 25.12. | – (überholt #283) |
| Editor › Trimmen › Zeitleiste | `trimmen-zeitleiste.jpg`, `trimmen-schneiden.jpg` (Linie steht), `trimmen-alles.jpg` | Runde 5, 30.12., Vorschlag 1 „Orange“ | #460 (überholt #418) |
| Editor › Trimmen › Ablauf | `trimmen-ablauf.jpg` | Runde 5, 30.12. | #460 |
| Editor › Trimmen › Feinschnitt | `trimmen-feinschnitt.jpg`, `trimmen-naht.jpg` | Runde 5, 30.12. | #460 |
| Editor › Trimmen › Ton gelöst | `trimmen-geloest.jpg`, `trimmen-geloest-feinschnitt.jpg` | Runde 5, 30.12. | #460 |
| Editor › Trimmen › Tonspur gewählt, stumm | `trimmen-tonspur.jpg`, `trimmen-tonspur-stumm.jpg` | Runde 5, 30.12. | #460 |
| Editor › Trimmen › Keine Wiederholung | `trimmen-durchlauf-nichts.jpg` | Runde 5, 30.12. | #460 |
| Editor › Trimmen › Kurven | `trimmen-kurven-tempo.jpg`, `trimmen-kurven-lautstaerke.jpg`, `trimmen-kurven-ohne-ton.jpg` | Runde 3, Aussehen Runde 5 (30.12.) | #420, #460 |
| Editor › Trimmen › Ton | `trimmen-ton-original.jpg`, `trimmen-ton-eigener.jpg`, `trimmen-ton-aufnahme.jpg`, `trimmen-ton-aufnahme-loeschen.jpg`, `trimmen-ton-aufnahme-laenger.jpg`, `trimmen-ton-aufnahme-fertig.jpg`, `trimmen-ton-fertig.jpg` | Runde 3, Rekorder „Zwei Ziele“ aus Runde 4 (25.12. nachts) | #419 |
| Tablet quer › Trimmen | `tablet-quer-trimmen.jpg` | Runde 3, Aussehen Runde 5 (30.12.) | #418, #419, #460 |
| Packs › Liste | `packs-liste.jpg` | P1 (Umschalter-Fix) | #285 |
| Packs › Alle Sticker › Doppelte | `bibliothek-doppelte.jpg` | C + Hinweis „orange bleibt“ | #286 |
| Einstellungen › Editor | `export-qualitaet.jpg` | gebaut (main 42cf64a) | – |
| Einstellungen › Start | `einstellungen.jpg` | A, 17.12. abends (Reihe „Töne“ erst später) | #323 |
| Einstellungen › Schneller zum Sticker | `einstellungen-profi-tipps.jpg` | A, 17.12. abends | #324 |
| Tablet hoch › Zuschnitt | `tablet-hoch-zuschnitt-1.jpg`, `tablet-hoch-zuschnitt-2.jpg` | 17.12. abends | #336, #337 |
| Tablet hoch › Text / Stift / Sticker / Look / Freistellen | `tablet-hoch-text.jpg`, `tablet-hoch-stift.jpg`, `tablet-hoch-sticker.jpg`, `tablet-hoch-look.jpg`, `tablet-hoch-freistellen.jpg` | 17.12. abends | #336, #337 |
| Tablet quer › Zuschnitt | `tablet-quer-zuschnitt-1.jpg`, `tablet-quer-zuschnitt-2.jpg` | 17.12. abends | #336, #337 |
| Tablet quer › Text / Stift / Sticker / Look / Freistellen | `tablet-quer-text.jpg`, `tablet-quer-stift.jpg`, `tablet-quer-sticker.jpg`, `tablet-quer-look.jpg`, `tablet-quer-freistellen.jpg` | 17.12. abends | #336, #337 |
| Editor › Ton (Standbild) | `standbild-ton.jpg`, `standbild-ton-eigener.jpg`, `standbild-ton-zeitleiste.jpg`, `standbild-ton-kurven.jpg` | wie Trimmen, 25.12. | #346 |
| Packs › Sticker mit Ton (Punkt) | `pack-ton-punkt.jpg` | A, 17.12. spät | #348 |
| Packs › Großansicht › Ton abspielen | `grossansicht-ton.jpg` | A, 17.12. spät | #348 |
| Teilen › Video mit Ton / Telegram ohne Ton | `teilen-video-mit-ton.jpg`, `teilen-telegram-ohne-ton.jpg` | A, 17.12. spät | #349 |
| Einstellungen › Sticker-Magnet › Ton übernehmen | `magnet-ton.jpg` | A, Standard an, 17.12. spät | #350 |
| Hinweis › WhatsApp zu alt für Töne | `hinweis-whatsapp-alt.jpg` | A, 17.12. spät | #351 |
| Weiter › Wohin damit? | `ablauf-pack.jpg` | A, 25.12., Texte aus Paket 3, 26.12. | #426 |
| Weiter › Pack ist voll / Sticker ersetzen | `ablauf-pack-voll.jpg`, `ablauf-ersetzen.jpg` | A, 25.12. | #426 |
| Weiter › Wird erstellt (Punktmatrix) | `ablauf-laden-anfang.jpg`, `ablauf-laden.jpg`, `ablauf-laden-schluss.jpg` | A, Welle rein und raus, 25.12. | #426 |
| Weiter › Gespeichert / In WhatsApp aktuell | `ablauf-gespeichert.jpg`, `ablauf-whatsapp-aktuell.jpg` | A, 25.12.; seit Paket 3 (26.12.) heißt es „In WhatsApp aktualisieren“ und „Startseite“ | #426 |
| Weiter › Zum Pack | `ablauf-zum-pack.jpg` | A, Sticker fliegt ins Raster, 25.12. | #427 |
| Packs › Hinweis nach dem Löschen | `hinweis-geloescht.jpg` | B, untere Leiste, 25.12. | #425 |
| Kurze Hinweise (alle Screens) | `hinweis-ueber-leiste.jpg` | Paket 5 „Ein Bewegungsgefühl“, 26.12.: immer über der unteren Leiste | – |
| Packs › Mülleimer als Kachel / Zeile | `packs-muelleimer-kachel.jpg`, `packs-muelleimer-zeile.jpg` | A, 25.12. | #424 |
| Packs › Sortieren (Auswahl dunkel) | `packs-sortieren.jpg` | Paket 2 „Ein Aussehen“, 26.12. | – |
| Packs › Pack löschen (rot) | `pack-loeschen.jpg` | Paket 2 „Ein Aussehen“, 26.12. | – |
| Teilen (Auswahl dunkel, normale Überschriften) | `teilen.jpg` | Paket 2 „Ein Aussehen“, 26.12., Texte aus Paket 3 | – |
| Einstellungen › Mein Stil (Karten) | `einstellungen-mein-stil.jpg` | Paket 2 „Ein Aussehen“, 26.12. | – |
| Packs › Umbenennen (gemeinsames Textfeld) | `pack-umbenennen.jpg` | Paket 2 „Ein Aussehen“, 26.12. | – |
