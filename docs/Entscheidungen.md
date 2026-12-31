# Entscheidungen

Kurze Notizen zu bewusst getroffenen Entscheidungen. Sie stehen hier, damit sie nicht in jeder
Session neu vorgeschlagen werden. Wer eine davon ändern will, ergänzt den Eintrag statt ihn zu löschen.

## `android/` ist handgepflegt, kein `expo prebuild`
**Entscheidung:** Der Ordner `android/` ist eingecheckt und wird direkt bearbeitet.
**Grund:** Der Kern der App (WebP-Renderer, Muxer, Sticker-Magnet, ContentProvider für WhatsApp) ist eigener
Kotlin-Code. `npx expo prebuild` würde ihn überschreiben. Config-Plugins für all das wären mehr Aufwand als Nutzen.
**Folge:** Manifest, Gradle und Kotlin direkt ändern. Expo-Pakete mit nativen Teilen trotzdem mit
`npx expo install` hinzufügen und danach prüfen, ob Gradle sie findet.

## Kein Expo Router, Navigation als State
**Entscheidung:** Zwei Tabs, ein Editor-Overlay und ein Einstellungen-Sheet laufen über einfachen State in `App.tsx`.
**Grund:** Die App hat keine Deep-Links mit Pfaden und kaum Bildschirmtiefe. Ein Router brächte Abhängigkeiten ohne Gewinn.

## Kein Sentry, Absturz-Protokoll nur lokal
**Entscheidung:** Abstürze landen in einem lokalen Protokoll (`CrashLog.kt`). Es verlässt das Handy nur,
wenn die Person „Fehlerbericht senden“ antippt. Auch Hänger stehen dort (`HangWatchdog.kt`): der Haupt-Thread
reagiert 2 s oder länger nicht (höchstens 5 pro App-Start, ohne „abgestürzt“-Hinweis), und Androids
„App reagiert nicht“ wird beim nächsten Start übernommen (Android 11+), ebenso Abstürze in nativem Code und
Abbrüche wegen Speichermangel, die unser eigener Code nicht sieht (mit Speicherverbrauch, ohne Speicherinhalte).
**Grund:** Datenschutz ohne Einwilligungsdialog, keine Drittanbieter in der Datenschutzerklärung, kein Konto nötig.

## Sticker-Magnet als Foreground-Service vom Typ `specialUse`
**Entscheidung:** Der Hintergrund-Dienst nutzt `foregroundServiceType="specialUse"`, nicht `dataSync`.
**Grund:** Seit Android 15 dürfen `dataSync`-Dienste nur 6 Stunden pro Tag laufen. Der Sticker-Magnet soll den ganzen Tag aktiv bleiben.

## Freistellen nur, wenn kostenlos
**Entscheidung:** Hintergrund entfernen nutzt nur kostenlose, auf dem Gerät laufende Bibliotheken.
**Grund:** Keine laufenden Kosten, keine Bilder in fremden Clouds.

## Jeder Push auf `main` ist ein Release
**Entscheidung:** Releases werden nicht gesammelt. Jeder Push mit App-Änderungen erzeugt eine neue Version.
**Grund:** Schnelles Ausprobieren auf dem eigenen Handy. Deshalb Änderungen über kleine, grüne PRs.

## Keine Farbverläufe, fünf feste Farben
**Entscheidung:** Orange `#FF6117` ist Marke und Standard, dazu Anthrazit `#252525` und Hellgrau. Seit 31.12.2026 sind auch Pink, Nachtblau, Waldgrün und Graphit wählbar, diese vier Ton in Ton; Orange behält das neutrale Grau. Kein freies Farbrad für die App, keine Verläufe, Schrift Inter. Jedes Widget hat seine eigene Farbe (Start: „Wie die App“), App-Symbol und Kachel bleiben orange. Eine freie Farbe gibt es nur für Widgets.
**Grund:** Ruhiges, einheitliches Erscheinungsbild. Details in [Design-Regeln](Design-Regeln).

## Sticker-Suche nur mit Emojis, offline
**Entscheidung:** „Text → Sticker“ sucht in allen Emojis (rund 1.900, deutsche Namen und Stichwörter aus Unicode CLDR über emojibase-data, MIT) und zeichnet sie mit der Emoji-Schrift des Handys. Keine Online-Quelle wie GIPHY. Die Liste baut `scripts/build-emoji-data.py` neu.
**Grund:** Kostenlos, ohne Internet und ohne Daten an Dritte. Tenor (Google) wurde im Juni 2026 abgeschaltet; GIPHY bräuchte einen Schlüssel, ein Logo und eine längere Datenschutzerklärung.

## Version aus `app.json`, nicht aus `package.json`
**Entscheidung:** Die Release-Version ist `<Major.Minor aus app.json>.<nächste freie Nummer>` (z. B. 1.0.3). Die Version in `package.json` wird nicht benutzt. `expo-doctor` warnt nicht mehr, dass Felder wie `icon` in `app.json` ohne prebuild nicht übernommen werden: das ist gewollt, Icons und Manifest pflegen wir direkt in `android/`.
**Grund:** Ohne prebuild ist `android/` die einzige Quelle für native Einstellungen; die letzte Stelle zählt von selbst hoch.

## Neustart der Zählung bei Version 1.0.0
**Entscheidung:** Am 27.12.2026 beginnt die sichtbare Version bei 1.0.0, vorher war es 2.1.310. Der `versionCode` läuft weiter. Die App vergleicht für den Update-Hinweis jetzt Versionsnamen (`src/app/updateLogic.ts`), nicht mehr die Lauf-Nummer im Tag.
**Grund:** 1.0.0 ist der erste Stand, der öffentlich vorgestellt wird. Apps mit 2.x halten 1.x für älter und brauchen deshalb einmal eine Installation von Hand, die Sticker bleiben dabei erhalten.

## Paket-Updates über Dependabot, gebündelt
**Entscheidung:** Dependabot schlägt einmal im Monat gebündelte Updates vor. Expo-SDK-Pakete nur als Patch; Minor/Major nur mit einem SDK-Upgrade über `npx expo install`.
**Grund:** Patches bringen Absturz-Fixes, ohne die SDK-Kompatibilität zu brechen.

## Reanimated: Transform und Deckkraft ohne Layout-Durchlauf
**Entscheidung:** In `package.json` ist der Reanimated-Schalter `ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS` an (`reanimated.staticFeatureFlags`, gilt beim nächsten Build). Bewegungen, die nur verschieben, strecken oder blenden, gehen damit direkt an die Ansicht, ohne jedes Bild den ganzen Baum neu zu berechnen.
**Grund:** Beim Wischen zwischen den Tabs ruckelte es, wenn gleichzeitig React neu zeichnete (10.12.). Animationen sollen deshalb nur `transform` und `opacity` ändern (`SlidingPill`, `HeaderMorph`). Wenn nach einem Update etwas springt oder hängen bleibt, diesen Schalter als Erstes wieder ausschalten.

## Galerie als native Android-`RecyclerView`-Ansicht (`NativeGalleryGridView`)
**Entscheidung:** Das Haupt-Galerieraster im Tab „Erstellen“ läuft als native Kotlin-Komponente (`android/.../gallery/` + `NativeGalleryGridViewManager`) mit `RecyclerView`, `GridLayoutManager`, RAM-`LruCache<Bitmap>`, `CancellationSignal`, LIFO-Dekodierung sowie nativem Fokus-Pinch-Zoom, Drag-Auswahl und Monats-Scrubber.
**Standard (verbindlich beibehalten):**
- **Single-Decode RAM-first:** Thumbnails werden direkt per `ContentResolver.loadThumbnail` in den RAM-`LruCache` dekodiert – kein JPEG-Re-Encode, kein Disk-Umweg, kein JS-Bridge-Roundtrip pro Kachel beim Scrollen.
- **Sofortiger Abbruch:** Recycelte ViewHolder brechen laufende Dekodierungen sofort per `CancellationSignal` ab und leeren alte Bitmaps, damit weder Arbeit verschwendet noch veraltete Bilder gezeigt werden.
- **Zero-JS im Scroll-Hotpath:** Ankommende Thumbnails und Scroll-Positionen lösen keine React-Re-Renders aus; Kacheln nutzen keine per-Zelle-Reanimated-Worklets.
- **Nahtloses Einblenden & Fokus-Zoom:** RAM-Treffer erscheinen sofort (0 ms), neue Dekodes blenden nativ in derselben `ImageView` ein (140 ms, 0 ms bei reduzierten Animationen). Pinch-Zoom skaliert das Raster 1:1 um das Fokus-Bild und blendet sauber ins Ziel-Raster über – ohne Reihen-Sprungchaos.
- **Einheitliche Raster-Geometrie (`GridLayout`):** `6 dp` Kachelabstand, `12 dp` Seitenrand, spaltenabhängige Rundung (`12 dp` bis 3 Spalten, `10 dp` bei 4, `8 dp` ab 5 Spalten) und gespeicherte Spaltenzahl ab dem ersten Frame – identisch in Galerie, „Alle Sticker“ und Sticker-Packs (`src/theme.ts` gespiegelt in `GalleryLayoutMath.kt`).
**Grund:** Eine zweistufige JS-Thumbnail-Pipeline (MediaStore → JPEG auf Disk → JS-Bridge → React-Re-Render → Fresco-Re-Decode) plus ~100 `PressableScale`-Worklets im Raster führt beim Scrollen in ungesehene Zeilen unvermeidlich zu Rucklern. Da nur Android ausgeliefert wird, liefert die native View System-Galerie-Qualität.

## Motiverkennung in einem eigenen Prozess
**Entscheidung:** Googles Motiverkennung (ML Kit) läuft nur in `SubjectRecognitionService` im Hilfsprozess `:motiv`. Die App schickt das Bild hin und bekommt die Masken zurück (`SubjectFinder`, `SubjectWire`). Stürzt der Prozess ab, startet die App ihn neu und fragt nach allen Motiven zusammen statt einzeln; getrennte Motive nimmt dann `MaskCleanup.apart` auseinander. Nach 45 Sekunden ohne Arbeit endet der Prozess.
**Grund:** Auf einem Galaxy S25 Ultra schloss sich die App immer wieder mit SIGSEGV, jedes Mal mit geladener Motiverkennung (25.12.). Der Code gehört Google und lässt sich nicht abfangen, solange er im Prozess der App läuft.
