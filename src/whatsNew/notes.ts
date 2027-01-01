/**
 * "Neu in dieser Version": short German bullets, one entry per pull request that changes
 * something people notice. Newest entry at the end, ids grow by one.
 * Keep each bullet short (one line on the phone) and plain, no internal terms.
 */
export interface WhatsNewEntry {
  /** Grows by one with every new entry; the app remembers the highest one shown. */
  id: number;
  /** Merge day, YYYY-MM-DD. Only for people reading this file. */
  date: string;
  /** 1 to 3 bullets. */
  items: string[];
}

export const WHATS_NEW: WhatsNewEntry[] = [
  {
    id: 1,
    date: '2026-12-06',
    items: [
      'Galerie: Zoomen mit zwei Fingern landet dort, wo deine Finger sind',
      'Sticker-Fang lässt sich per Samsung-Routine oder Tasker an- und ausschalten',
    ],
  },
  {
    id: 2,
    date: '2026-12-06',
    items: [
      'Hinweis, wenn eine neue Version zum Laden bereitliegt',
      'Export lässt sich abbrechen',
      'Packs zusätzlich im Google-Backup sichern',
    ],
  },
  {
    id: 3,
    date: '2026-12-06',
    items: [
      'Ein „+“ auf beiden Tabs: neuer Sticker oder neues Pack',
      'Beim Einfügen aus der Zwischenablage siehst du sofort, was passiert',
    ],
  },
  {
    id: 4,
    date: '2026-12-07',
    items: [
      'Rundung mit den Stufen Eckig, TikTok und Eigene',
      'Editor-Tabs zeigen das Symbol über dem Namen',
    ],
  },
  {
    id: 5,
    date: '2026-12-07',
    items: ['Nach einem Update siehst du einmal kurz, was neu ist'],
  },
  {
    id: 6,
    date: '2026-12-07',
    items: [
      'Zuschnitt: Farbe der Kontur direkt unter der Dicke',
      'Freistellen: Auto und Stift einzeln oder zusammen einschalten',
      'Freistellen: Hintergrundfarbe auf Wunsch auch im Sticker',
    ],
  },
  {
    id: 7,
    date: '2026-12-07',
    items: ['Sticker-Fang-Widget: Schalter für an/aus, der Rest öffnet die App'],
  },
  {
    id: 8,
    date: '2026-12-07',
    items: [
      'GIFs und Videos: Hintergrund entfernen siehst du sofort im Editor',
      'Beim Freistellen zeigt das Bild, dass gerade gearbeitet wird',
    ],
  },
  {
    id: 9,
    date: '2026-12-07',
    items: [
      'Einstellungen: dein Name unter den Packs in WhatsApp',
      'Einstellungen: Speicherplatz sehen und Zwischenspeicher leeren',
      'Einstellungen: Mein Stil, Neuigkeiten, Update-Suche und Einführung',
    ],
  },
  {
    id: 10,
    date: '2026-12-07',
    items: [
      'Packs aufteilen: im Pack-Menü oder Sticker in ein neues Pack verschieben',
      'Zusammenführen geht auch über 30 Sticker: das Pack wird aufgefüllt',
    ],
  },
  {
    id: 11,
    date: '2026-12-07',
    items: [
      'Mein Stil: Format, Schrift, Effekt und Filter jetzt einstellbar',
      'Mein Stil: die Vorschau zeigt, was du ein- und ausschaltest',
    ],
  },
  {
    id: 12,
    date: '2026-12-07',
    items: [
      'Galerie: bis zu 100 Bilder auf einmal auswählen',
      'Erkannter Rahmen sitzt ein paar Pixel weiter innen, ohne hellen Rand',
    ],
  },
  {
    id: 13,
    date: '2026-12-07',
    items: [
      'Unten zweimal tippen: Galerie springt nach oben, Packs zur Übersicht',
      'Pack öffnet schneller, ohne grauen Fleck nach dem Speichern',
      'Filter-Leiste läuft weich vor dem Filter-Knopf aus',
    ],
  },
  {
    id: 14,
    date: '2026-12-07',
    items: [
      'Videos und Bildschirmaufnahmen werden viel schneller zu Stickern',
      'Animierte Sticker sind schärfer, Text auf Bild-Stickern gestochen scharf',
    ],
  },
  {
    id: 15,
    date: '2026-12-07',
    items: ['Speichern geht fast sofort: der Sticker entsteht schon in der Vorschau'],
  },
  {
    id: 16,
    date: '2026-12-07',
    items: [
      'Express-Fang speichert Screenshots in deinem Stil',
      'Als GIF geteilt: echte Farben und glatte Ecken',
      'Neue Packs zeigen in WhatsApp ruhige Platzhalter statt Nummern',
    ],
  },
  {
    id: 17,
    date: '2026-12-07',
    items: [
      'Pack teilen: erst die App wählen, dann nur passende Arten',
      'Telegram nur noch einmal im Teilen-Menü, ohne Hinweis-Kasten',
      'Pack-Ansicht aufgeräumt: Teilen nur noch über den Knopf oben',
    ],
  },
  {
    id: 18,
    date: '2026-12-07',
    items: [
      'Videos freistellen: nur im gewählten Ausschnitt, weniger Flackern',
      'Freigestellte Videos: eigene Hintergrundfarbe oder Vorschläge',
    ],
  },
  {
    id: 19,
    date: '2026-12-08',
    items: [
      'Große Systemschrift: Texte wachsen mit, Knöpfe bleiben heil',
      'Beim Laden zeigen Galerie und Packs ruhige graue Kacheln',
      'Ist das Handy fast voll, sagt die App es vor dem Speichern',
    ],
  },
  {
    id: 20,
    date: '2026-12-08',
    items: ['Neu im Plus-Menü: Foto aufnehmen und direkt zum Sticker machen'],
  },
  {
    id: 21,
    date: '2026-12-08',
    items: ['Text als Sprechblase oder Banner: unter Text → Schrift, Farbe frei wählbar'],
  },
  {
    id: 22,
    date: '2026-12-08',
    items: ['Mehrere Fotos wählen, „Animation“ tippen: ein Daumenkino-Sticker entsteht'],
  },
  {
    id: 23,
    date: '2026-12-08',
    items: [
      'Text: alle Einstellungen auf einer Seite, Farbe und Kontur nebeneinander',
      'Leiste mit allen Texten, Stickern und Linien: antippen, mit × löschen',
      'Bis zu 10 Texte und Sticker, ruhigere Knöpfe und eckige Farbfelder',
    ],
  },
  {
    id: 24,
    date: '2026-12-08',
    items: [
      'Zuschnitt, Look, Freistellen und Trimmen im gleichen ruhigen Knopf-Stil',
      'Schmale Regler direkt in der Reihe, Farben mit zuletzt genutzten',
    ],
  },
  {
    id: 25,
    date: '2026-12-08',
    items: [
      'Der Sticker nutzt im Editor die ganze Höhe bis zum Werkzeug-Bereich',
      'Malen mit Pinsel und Stift springt nicht mehr mitten im Strich',
      'Ruhiger: keine Zoom-Knöpfe und Hinweise mehr, Doppeltipp zoomt zurück',
    ],
  },
  {
    id: 26,
    date: '2026-12-08',
    items: ['Look: neuer Regler „Stärke“, wie kräftig der Filter wirkt'],
  },
  {
    id: 27,
    date: '2026-12-08',
    items: ['Text-Effekte mit Symbolen, Stift zeigt seine Dicke als Punkt am Regler'],
  },
  {
    id: 28,
    date: '2026-12-08',
    items: [
      'Freistellen: neues Werkzeug „Kreis“, nur den Rand malen',
      'Kreis findet das Motiv darin oder nimmt die ganze Fläche',
      'Pinsel-Knöpfe und Vorher-Auge liegen unten im Werkzeug-Bereich, nicht im Bild',
    ],
  },
  {
    id: 29,
    date: '2026-12-08',
    items: [
      'Trimmen: weiße Linie halten zeigt Bild für Bild',
      'Loslassen, dann Anfang oder Ende genau dort setzen',
      'Abspielen, Länge und wie flüssig es wird in einer Reihe',
    ],
  },
  {
    id: 30,
    date: '2026-12-08',
    items: [
      'Freistellen zeigt vier Vorschauen: Original, Motiv, Mit Kontur, Auf Weiß',
      'Ein Tipp auf eine Vorschau übernimmt sie, danach wie gewohnt anpassen',
    ],
  },
  {
    id: 31,
    date: '2026-12-08',
    items: [
      'Drehen: neuer Regler „Winkel“, Foto gradweise schräg stellen',
      'Das Bild zoomt dabei so weit, dass keine leeren Ecken entstehen',
    ],
  },
  {
    id: 32,
    date: '2026-12-08',
    items: [
      'Farbfelder lange drücken und eigene Farbe festlegen, sie bleiben gespeichert',
      'Pipette: Farbe direkt aus dem Bild nehmen, mit Lupe',
      'Farbrad statt Plus für jede beliebige Farbe',
    ],
  },
  {
    id: 33,
    date: '2026-12-08',
    items: [
      'Sticker-Tab: neben Emojis auch Fotos aus der Galerie einfügen',
      'Unter „Meine“ eigene Sticker auf einen neuen Sticker setzen',
    ],
  },
  {
    id: 34,
    date: '2026-12-08',
    items: ['Text-Tab so hoch wie die anderen Tabs: Umschalter und Elemente in einer Zeile'],
  },
  {
    id: 35,
    date: '2026-12-08',
    items: [
      'Tablet: App dreht mit, Editor mit Seitenleiste und Chat-Vorschau',
      'Packs sortieren, auf dem Tablet Liste und Pack nebeneinander',
      'Bilder im geteilten Bildschirm einfach in die App ziehen',
    ],
  },
  {
    id: 36,
    date: '2026-12-08',
    items: ['Tablet: Einstellungen, Knöpfe und Dialoge stehen schmal in der Mitte'],
  },
  {
    id: 37,
    date: '2026-12-08',
    items: [
      'Tablet-Editor: Leiste sichtbar wegschieben, eingeklappt bleibt nur der Griff',
      'Haus-Knopf in der Leiste, Bild steht mittig und frei von der Gestenleiste',
    ],
  },
  {
    id: 38,
    date: '2026-12-08',
    items: [
      'Tablet: Chat-Vorschau sieht aus wie ein echter Chat, auch im Text-Tab',
      'GIFs laufen in der Vorschau flüssig, ohne nachzuladen',
    ],
  },
  {
    id: 39,
    date: '2026-12-08',
    items: [
      'Zuschnitt: abgerundete Ecken sind abgedunkelt, die Rundung ist gut zu sehen',
      'Einstellungen: wähle, mit welcher Rundung neue Sticker starten (z. B. Eckig)',
    ],
  },
  {
    id: 40,
    date: '2026-12-08',
    items: ['Farben: 7 eigene Felder und Pipette, lange drücken ändert ein Feld'],
  },
  {
    id: 41,
    date: '2026-12-08',
    items: ['Schere bei Text und Sticker: an der Bildkante abschneiden oder ganz zeigen'],
  },
  {
    id: 42,
    date: '2026-12-08',
    items: [
      'Freistellen neu: „Auswahl“ (Auto und Stift zusammen) und „Rand“',
      'Glatte Schnittkante mit Glätte-Regler, Hintergrund auch durchsichtig',
      'Schere: Kontur hört am Bildrand auf oder läuft daran entlang',
    ],
  },
  {
    id: 43,
    date: '2026-12-08',
    items: [
      'Trimmen: Anfang und Ende als runde Knöpfe über der Leiste',
      '„Hin und her“ läuft in der Vorschau rückwärts flüssig',
    ],
  },
  {
    id: 44,
    date: '2026-12-08',
    items: [
      'Pack: WhatsApp-Knopf zeigt, wie viele neue Sticker noch nicht drin sind',
      'Tablet: Packs starten auf der Übersicht, „Alle Packs“ als Karte daneben',
    ],
  },
  {
    id: 45,
    date: '2026-12-08',
    items: ['Sticker-Fang: sechs App-Vorschläge mit Icon, jede andere App per Suche'],
  },
  {
    id: 46,
    date: '2026-12-09',
    items: [
      'Neu: Packs mit Google Drive abgleichen (Einstellungen → Sync)',
      'Alle Geräte haben dieselben Packs, gespeichert in deinem eigenen Drive',
    ],
  },
  {
    id: 47,
    date: '2026-12-09',
    items: ['Sync: auf zwei Geräten geändertes Pack behält alle Sticker beider Seiten'],
  },
  {
    id: 48,
    date: '2026-12-09',
    items: [
      'Neu: Mülleimer unter den Packs, Gelöschtes 30 Tage lang zurückholen',
      'Gilt für ganze Packs und einzelne Sticker, auf allen Geräten',
    ],
  },
  {
    id: 49,
    date: '2026-12-09',
    items: [
      'Neues App-Icon: der Magnet, passend in Hell und Dunkel',
      'Sticker-Fang, Kachel und Benachrichtigungen zeigen jetzt den Magneten',
    ],
  },
  {
    id: 50,
    date: '2026-12-10',
    items: [
      'Sticker-Fang heißt jetzt Sticker-Magnet, Express-Fang heißt Express-Magnet',
      'Dein bisheriges Pack wird weiter gefüllt, neue heißen „Sticker-Magnet“',
    ],
  },
  {
    id: 51,
    date: '2026-12-10',
    items: [
      'Editor: „Format“ heißt jetzt „Zuschnitt“, „Seiten“ heißt „Verhältnis“',
      'Eigene Sticker heißen jetzt „Sticker“, der Hinweis beim Freistellen ist weg',
    ],
  },
  {
    id: 52,
    date: '2026-12-10',
    items: [
      'Alle Editor-Tabs sind gleich hoch, beim Wechseln springt nichts mehr',
      'Emojis und Bilder unter „Sticker“ scrollst du jetzt nach unten',
    ],
  },
  {
    id: 53,
    date: '2026-12-10',
    items: [
      'Im Editor oben links jetzt ein Haus statt des Pfeils',
      'Vor dem Verlassen fragt der Editor immer „Bearbeitung verlassen?“',
    ],
  },
  {
    id: 54,
    date: '2026-12-10',
    items: [
      'Pack löschen fragt jetzt im App-Stil nach und klappt auch aus dem Menü',
      'Gelöschte Packs liegen 30 Tage im Mülleimer, nichts ist sofort weg',
    ],
  },
  {
    id: 55,
    date: '2026-12-10',
    items: [
      'Freistellen bei Videos sieht jetzt aus wie bei Fotos: „Auswahl“ und „Rand“',
      'Farbe hinter dem Motiv: deine eigenen Farben, erstes Feld durchsichtig',
    ],
  },
  {
    id: 56,
    date: '2026-12-10',
    items: [
      'Neu beim Stift: der Radierer. „Strich“ nimmt eine ganze Linie weg',
      '„Fläche“ radiert nur dort, wo du wischst; die Dicke gilt auch fürs Radieren',
    ],
  },
  {
    id: 57,
    date: '2026-12-10',
    items: ['Klappst du die Werkzeuge ein oder aus, gleitet das Bild mit statt zu springen'],
  },
  {
    id: 58,
    date: '2026-12-10',
    items: ['Im Pack mit zwei Fingern zoomen: größere oder mehr Sticker nebeneinander'],
  },
  {
    id: 59,
    date: '2026-12-10',
    items: [
      'Packs: Zahnrad oben wie auf der Startseite',
      'Neue Filterleiste: Alle, Animiert, Statisch, dazu Suche, Sortieren, Liste/Raster',
    ],
  },
  {
    id: 60,
    date: '2026-12-10',
    items: [
      'Neue Pack-Karten: größere Vorschau, dicker Füllbalken mit „27/30“',
      'Gestrichelter Rand: das Pack ist noch nicht in WhatsApp',
      'Rasteransicht mit 9 Stickern pro Pack',
    ],
  },
  {
    id: 61,
    date: '2026-12-10',
    items: [
      'Sticker halten und auf ein Pack ziehen: so verschiebst du sie',
      'Die dunkle Leiste zeigt 1 bis 3 Reihen Packs, wische für mehr',
    ],
  },
  {
    id: 62,
    date: '2026-12-10',
    items: [
      'Text, Stift, Sticker: tippe nochmal auf den offenen Tab zum Wechseln',
      'Drei Punkte zeigen, wo du bist; so bleibt mehr Platz für die Werkzeuge',
    ],
  },
  {
    id: 63,
    date: '2026-12-10',
    items: [
      'Zurück aus einem Pack: die Übersicht ist sofort da, ohne Nachladen',
      'Tablet drehen im Editor: Bild und Video laden nicht mehr neu',
    ],
  },
  {
    id: 64,
    date: '2026-12-10',
    items: [
      'Einstellungen neu: vier Schnell-Kacheln oben, darunter drei Gruppen',
      'Jede Zeile zeigt ihren Stand und öffnet eine eigene Seite',
      'Statt kleiner Schalter: „An“ und „Aus“ zum Antippen',
    ],
  },
  {
    id: 65,
    date: '2026-12-10',
    items: [
      'Google Drive hat eine eigene Seite mit Stand und „Jetzt abgleichen“',
      'Einschalten hängt nicht mehr: der erste Abgleich läuft im Hintergrund',
      'Neu: „Nur im WLAN“',
    ],
  },
  {
    id: 66,
    date: '2026-12-10',
    items: [
      'Tablet: der Griff ist jetzt die Kante der Karte selbst',
      'Eingeklappt schaut eine Lasche mit orangem Strich am Rand heraus',
    ],
  },
  {
    id: 67,
    date: '2026-12-10',
    items: [
      'Tablet: Mein Stil öffnet in der Werkzeug-Karte statt mitten im Bild',
      'Das Bild zeigt Rundung, Kontur und Look gleich live',
    ],
  },
  {
    id: 68,
    date: '2026-12-10',
    items: [
      'Tablet quer: ein offenes Pack zeigt links Symbol, Name und Knöpfe',
      'Rechts alle Sticker groß, Zurück schrumpft das Pack in seine Karte',
    ],
  },
  {
    id: 69,
    date: '2026-12-10',
    items: [
      'Tablet hochkant: jede Einstellung in einer eigenen Karte, alles offen',
      'Look zeigt Helligkeit, Kontrast und Sättigung auf einmal',
    ],
  },
  {
    id: 70,
    date: '2026-12-10',
    items: [
      'Tablet hochkant: Text, Stift und Sticker als Karten nebeneinander',
      'Tipp auf eine kleine Karte macht sie groß, Textfarben ohne Aufklappen',
    ],
  },
  {
    id: 71,
    date: '2026-12-10',
    items: ['Tablet quer: breitere Spalte rechts mit denselben Karten wie hochkant'],
  },
  {
    id: 72,
    date: '2026-12-10',
    items: [
      'Tablet: Karten überlappen nicht mehr und werden nicht mehr abgeschnitten',
      'Chat-Vorschau im Editor entfernt, Punkte stehen jetzt unter dem Text-Icon',
      'Plus und Einstellungen sitzen auf dem Tablet ganz am Rand',
    ],
  },
  {
    id: 73,
    date: '2026-12-10',
    items: ['Tablet: untere Leiste Erstellen/Packs liegt nicht mehr unter der Taskleiste'],
  },
  {
    id: 74,
    date: '2026-12-10',
    items: [
      'Wischen zwischen Erstellen und Packs läuft flüssiger',
      'Galerie scrollt ruhiger, während die Vorschaubilder laden',
    ],
  },
  {
    id: 75,
    date: '2026-12-10',
    items: [
      'Hinweise und Rückfragen erscheinen jetzt im Design der App',
      'Sticker-Magnet zeigt, wenn die Kachel schon in der Schnellstartleiste liegt',
    ],
  },
  {
    id: 76,
    date: '2026-12-10',
    items: [
      'Pack: „+ Neu“ bleibt beim Auswählen stehen',
      'Die Pack-Leiste kommt erst mit „Sortieren“ und ist jetzt dunkel',
    ],
  },
  {
    id: 77,
    date: '2026-12-10',
    items: [
      'Knöpfe, Karten und Zeilen geben beim Tippen überall gleich nach',
      'Seiten, Fenster und Leisten gleiten jetzt weich herein und hinaus',
      'An/Aus beim Teilen, Pack empfangen und Mein Stil als App-Schalter',
    ],
  },
  {
    id: 78,
    date: '2026-12-10',
    items: ['Packs: Liste und Raster zeigen denselben dicken Füllbalken mit Zahl'],
  },
  {
    id: 79,
    date: '2026-12-10',
    items: [
      'Sticker im Pack einfach halten und an eine neue Stelle ziehen',
      'Sortieren zeigt die Pack-Leiste jetzt anstelle der Aktionsleiste',
      'Beim Auswählen blitzt keine falsche Leiste mehr auf',
    ],
  },
  {
    id: 80,
    date: '2026-12-11',
    items: ['Tablet: beim Drehen im Pack bleiben alle Sticker sichtbar'],
  },
  {
    id: 81,
    date: '2026-12-11',
    items: [
      'Beim Ziehen hängt der Sticker selbst am Finger – mehrere als Fächer mit Zahl',
      'Sortieren-Leiste: am Tablet größer, weich ziehbar und passt sich den Packs an',
    ],
  },
  {
    id: 82,
    date: '2026-12-11',
    items: [
      'Im Pack wieder per Halten und Wischen mehrere Sticker auswählen',
      'Sortieren-Leiste überarbeitet mit klarem Hinweis und „Fertig“-Knopf unten',
    ],
  },
  {
    id: 83,
    date: '2026-12-11',
    items: [
      'Sticker bleiben in Packs und beim Drehen auf dem Tablet immer sichtbar',
      'Pack-Übersicht zeigt ruhige Standbilder; GIFs im Pack lassen sich pausieren',
      'Sticker ziehen läuft flüssig, Aktions- und Sortieren-Leiste passen zum Raster',
    ],
  },
  {
    id: 84,
    date: '2026-12-11',
    items: ['Langes Drücken trifft das richtige Pack. Der Mülleimer reagiert auf Tippen.'],
  },
  {
    id: 85,
    date: '2026-12-13',
    items: ['Scheitert das Ersetzen eines Stickers, bleibt das Original im Pack.'],
  },
  {
    id: 86,
    date: '2026-12-14',
    items: ['Beim Ziehen bleiben verdeckte Packs und die Knöpfe auf den Karten außen vor.'],
  },
  {
    id: 87,
    date: '2026-12-14',
    items: ['Beim Drehen und Ändern der Fenstergröße bleibt derselbe Sticker im Blick.'],
  },
  {
    id: 88,
    date: '2026-12-14',
    items: [
      'Beim erneuten Wischen gleiten die Tabs ohne Sprung weiter.',
      'Mit „Animationen entfernen“ behalten Knöpfe beim Drücken ihre Größe.',
    ],
  },
  {
    id: 89,
    date: '2026-12-14',
    items: [
      'Beim Tippen sind die Farbfelder für Text leichter zu treffen.',
      'Brichst du das Ziehen ab, bleibt der Sticker an seinem Platz.',
      'Auf Tablets ist die Leiste zum Speichern jetzt mittig ausgerichtet.',
    ],
  },
  {
    id: 90,
    date: '2026-12-14',
    items: ['Beim erneuten Ziehen folgt das Menü dem Finger ohne Positionssprung.'],
  },
  {
    id: 91,
    date: '2026-12-14',
    items: ['Nach einem App-Neustart kannst du deine Bearbeitung fortsetzen.'],
  },
  {
    id: 92,
    date: '2026-12-14',
    items: ['Der seitliche Werkzeuggriff folgt beim erneuten Ziehen dem Finger.'],
  },
  {
    id: 93,
    date: '2026-12-14',
    items: [
      'Die Statussymbole sind auch in der hellen Vorschau gut lesbar.',
      'Die Vorschau passt sich an kleine geteilte Fenster an.',
    ],
  },
  {
    id: 94,
    date: '2026-12-14',
    items: [
      'Ziehst du mehrere Bilder in die App, öffnet sich das erste, der Rest wartet.',
      'Lässt sich eine geteilte Datei nicht öffnen, sagt dir die App jetzt warum.',
    ],
  },
  {
    id: 95,
    date: '2026-12-14',
    items: ['Empfangene Packs, die WhatsApp ablehnen würde, erklärt die App vorher genau.'],
  },
  {
    id: 96,
    date: '2026-12-14',
    items: [
      'Die Sicherung enthält jetzt auch Mein Stil, Farbfelder und deine Einstellungen.',
      'Vor dem Wiederherstellen wählst du je Pack: behalten, ersetzen oder weglassen.',
    ],
  },
  {
    id: 97,
    date: '2026-12-14',
    items: [
      'Unter Packs gibt es jetzt „Alle Sticker“: alle Sticker an einem Ort mit Suche.',
      'Filter für Favoriten, zuletzt benutzt, GIFs und Bilder.',
      'Mehrere Sticker lange drücken und auf einmal in ein Pack kopieren.',
    ],
  },
  {
    id: 98,
    date: '2026-12-14',
    items: [
      'Texte und Sticker rasten beim Ziehen an Rand, Mitte und anderen Elementen ein.',
      'Eine orange Linie zeigt, woran es einrastet. Mit zwei Fingern rastet nichts.',
    ],
  },
  {
    id: 99,
    date: '2026-12-14',
    items: ['GIFs und Videos laufen auf Wunsch rückwärts: Trimmen → Abspielen → Richtung.'],
  },
  {
    id: 100,
    date: '2026-12-14',
    items: [
      'Neu unter Trimmen: „Frames“ zeigt jedes Bild einzeln.',
      'Einzelne Bilder rausnehmen („Weg“) oder doppelt so lang zeigen („Länger“).',
    ],
  },
  {
    id: 101,
    date: '2026-12-14',
    items: [
      'Neue Sticker merken sich ihren Aufbau: „Bearbeiten“ im Pack öffnet alles wieder.',
      'Texte, Emoji und Linien bleiben einzeln änderbar, Speichern ersetzt den Sticker.',
    ],
  },
  {
    id: 102,
    date: '2026-12-14',
    items: [
      'Neues Element-Menü (⋯): nach vorn oder hinten, Kopie, ausblenden, sperren.',
      'Texte und Sticker lassen sich jetzt halb durchsichtig machen (Deckkraft).',
    ],
  },
  {
    id: 103,
    date: '2026-12-15',
    items: ['Sicherst du alle Packs, kannst du deine Sticker auch danach weiterbearbeiten.'],
  },
  {
    id: 104,
    date: '2026-12-15',
    items: [
      'Kopierte und verschobene Sticker bleiben in jedem Pack separat bearbeitbar.',
      'Die GIF-Vorschau zeigt länger eingestellte Bilder entsprechend länger.',
      'Position, Größe und Winkel lassen sich im Element-Menü genau einstellen.',
    ],
  },
  {
    id: 105,
    date: '2026-12-15',
    items: [
      'Mit Google Drive kannst du Sticker auch auf dem zweiten Gerät weiterbearbeiten.',
      'Video-Sticker brauchen zum Weiterbearbeiten viel weniger Speicher.',
      'Beschädigte Sicherungen erkennt die App, bevor sie etwas ersetzt.',
    ],
  },
  {
    id: 106,
    date: '2026-12-16',
    items: ['Zieh Texte und Sticker in der Ebenenleiste nach vorn oder hinten.', 'Halte eine Ebene gedrückt, um ihre Einstellungen zu öffnen.'],
  },
  {
    id: 107,
    date: '2026-12-16',
    items: ['Wische über genaue Werte oder tippe sie ein. Richte Ebenen aus und spiegle sie.'],
  },
  {
    id: 108,
    date: '2026-12-16',
    items: ['Finde gleiche Sticker unter „Doppelte“ und wähle, welche Kopie bleibt.'],
  },
  {
    id: 109,
    date: '2026-12-16',
    items: ['Wähle mehrere Frames und ändere ihre Dauer. Standbilder tragen einen Stern.'],
  },
  {
    id: 110,
    date: '2026-12-16',
    items: ['Zieh Sticker aus der Großansicht oder im geteilten Fenster in andere Apps.'],
  },
  {
    id: 111,
    date: '2026-12-16',
    items: ['Wähle die Export-Qualität: Flüssig, Normal, Scharf oder Klein.'],
  },
  {
    id: 112,
    date: '2026-12-16',
    items: ['Der Text-Tab passt wieder ganz hinein.', 'Das Schloss vorn in der Ebenenleiste ist weg.'],
  },
  {
    id: 113,
    date: '2026-12-16',
    items: ['Unter Trimmen › Frames siehst du in der Zeitzeile, welcher Frame gewählt ist.'],
  },
  {
    id: 114,
    date: '2026-12-16',
    items: ['Sticker wie auf der Handy-Tastatur: mehr Emojis auf einen Blick.', 'Kategorien und Suche stehen unten in einer Leiste.'],
  },
  {
    id: 115,
    date: '2026-12-16',
    items: ['Halte eine Ebene gedrückt: Alle Einstellungen stehen jetzt auf einer Karte.', 'Wechsle dort mit ‹ › die Ebene. Das Bild bleibt hell.'],
  },
  {
    id: 116,
    date: '2026-12-16',
    items: [
      'Packs als Raster: Der Umschalter zu „Alle Sticker“ ist wieder ganz zu sehen.',
      'Sticker: „Zuletzt“ bleibt eine Reihe, Emojis ohne Bild auf dem Handy sind weg.',
      'Doppelte zeigen „orange bleibt“, die Ebenen-Karte hebt den Namen weiß hervor.',
    ],
  },
  {
    id: 117,
    date: '2026-12-16',
    items: [
      'Text, Stift und Sticker sagen dir, was zu tun ist, solange noch nichts da ist.',
      'Der Text-Tab sitzt genau im Raster und füllt die Höhe ganz aus.',
    ],
  },
  {
    id: 118,
    date: '2026-12-16',
    items: ['Sticker: Solange noch nichts aufgeklebt ist, siehst du vier Reihen Emojis.'],
  },
  {
    id: 119,
    date: '2026-12-16',
    items: [
      'Starte die Motiverkennung direkt unter „Rand“. Schau Videos freigestellt an.',
      'Stelle unter „Look“ ein, wie warm das Bild wirkt und wie dunkel die Ränder sind.',
      'Wähle Frames in der größeren Zeitleiste. Die Farblinie zeigt die flüssige Länge.',
    ],
  },
  {
    id: 120,
    date: '2026-12-16',
    items: ['Der automatische Zuschnitt prüft die Kanten und entfernt einfarbige Ränder.'],
  },
  {
    id: 121,
    date: '2026-12-16',
    items: ['Verkleinere oder vergrößere den Zuschnitt unter „Rand“ pixelweise.'],
  },
  {
    id: 122,
    date: '2026-12-16',
    items: ['Im freien Zuschnitt rasten die Griffe an starken Bildkanten ein.'],
  },
  {
    id: 123,
    date: '2026-12-17',
    items: [
      'Stift: Neu ist der Marker, breiter und halb durchsichtig.',
      'Kreis und Rechteck: antippen, dann auf dem Bild aufziehen.',
    ],
  },
  {
    id: 124,
    date: '2026-12-17',
    items: ['Zuschnitt: größere Knöpfe, alles füllt den Werkzeugbereich genau aus.'],
  },
  {
    id: 125,
    date: '2026-12-17',
    items: ['Tippe doppelt auf einen Zuschnittgriff, um beim Ziehen die Lupe zu nutzen.'],
  },
  {
    id: 126,
    date: '2026-12-17',
    items: [
      'Zuschnitt: Reiter statt Kreise, neu Motiv, 3:4, 9:16 und Hoch/Quer.',
      'Verhältnis lange drücken = eigenes Verhältnis für diesen Knopf.',
      'Neue Hilfe-Reihe: Magnet, Raster, Zoom und Vorschau, Rand als Regler.',
    ],
  },
  {
    id: 127,
    date: '2026-12-17',
    items: ['Die Zuschnitt-Lupe erscheint sofort beim Doppeltipp und Halten.'],
  },
  {
    id: 128,
    date: '2026-12-17',
    items: ['Fülle abgerundete Bildecken passend, ohne den Zuschnitt zu verkleinern.'],
  },
  {
    id: 129,
    date: '2026-12-17',
    items: ['Fotos links oder rechts drehen, kippen und am Horizont gerade ausrichten.'],
  },
  {
    id: 130,
    date: '2026-12-17',
    items: ['Konturen gibt es jetzt auch gestrichelt, gepunktet und als Kritzel.'],
  },
  {
    id: 131,
    date: '2026-12-17',
    items: [
      'Linien sind jetzt Ebenen: verschieben, drehen, größer ziehen, sortieren.',
      'Das ✕ im gewählten Chip löscht sofort, „Rückgängig“ holt es zurück.',
      'Im Stift-Tab lässt sich das gewählte Element einfach verschieben.',
    ],
  },
  {
    id: 132,
    date: '2026-12-17',
    items: ['Die Rundung lässt sich jetzt für jede Ecke einzeln einstellen.'],
  },
  {
    id: 133,
    date: '2026-12-17',
    items: ['Der Stift zeichnet glatte Linien. Ein Tipp auf freie Fläche wählt ab.', 'Kreise und Rechtecke behalten beim Vergrößern ihre Strichstärke.'],
  },
  {
    id: 134,
    date: '2026-12-17',
    items: ['Beim Trimmen sind Ablauf und Richtung jetzt in einer Reihe.'],
  },
  {
    id: 135,
    date: '2026-12-17',
    items: ['Sticker lassen sich flüssiger verschieben.', 'Tablets zeigen zwei gleich hohe Werkzeugkarten mit Seitenwechsel.'],
  },
  {
    id: 136,
    date: '2026-12-17',
    items: ['Packs und Sicherung sind an einem Ort. Tipps zeigen schnelle App-Starts.', 'Alle Sticker lassen sich wie die Galerie mit zwei Fingern zoomen.'],
  },
  {
    id: 137,
    date: '2026-12-17',
    items: [
      'Ecken füllen mit weichem Verlauf, Weichheit frei von 0 bis 30 px.',
      'Helle Ecken werden nach dem Zuschnitt erkannt und angeboten.',
      'Drehen, Rundung, Kontur: Rahmen bleibt fest, Zoom bleibt an.',
    ],
  },
  {
    id: 138,
    date: '2026-12-17',
    items: [
      'Elemente behalten ihr gezogenes Format, die Griffe sind leichter zu greifen.',
      'Horizont-Linie ziehen und leere Ecken nach dem Drehen füllen.',
      'Am Tablet folgen Werkzeugkarten beim Wischen und sind gleich hoch.',
    ],
  },
  {
    id: 139,
    date: '2026-12-17',
    items: [
      'Pipette endet nach dem Loslassen. Kontur aus: gewählte Art nochmal tippen.',
      'Kreis und Rechteck haben eigene Symbole. Ecken-Knopf mit Farbeimer.',
      'Tablet: Ecken füllen als eigene Karte, nichts überlappt mehr.',
    ],
  },
  {
    id: 140,
    date: '2026-12-17',
    items: [
      'Zuschnitt aufgeräumt: je vier gleich breite Knöpfe, 9:16 entfällt.',
      'Untertab-Leisten im Editor haben dieselbe Form wie die Knöpfe.',
    ],
  },
  {
    id: 141,
    date: '2026-12-18',
    items: [
      'Sticker mit Ton: Videoton, Datei oder Aufnahme spielt WhatsApp mit ab.',
      'Trimmen auf einer Seite: Bild- und Tonspur übereinander, Kette löst den Ton.',
      'Tempo und Lautstärke nebeneinander, Standbild per Stern an der Linie.',
    ],
  },
  {
    id: 142,
    date: '2026-12-18',
    items: ['Ein Hinweis hilft, wenn WhatsApp Sticker-Töne noch nicht abspielen kann.'],
  },
  {
    id: 143,
    date: '2026-12-18',
    items: ['Der Sticker-Magnet übernimmt auf Wunsch den Ton von Bildschirmaufnahmen.'],
  },
  {
    id: 144,
    date: '2026-12-18',
    items: ['Sticker mit Ton erkennen, abspielen, ändern oder entfernen.'],
  },
  {
    id: 145,
    date: '2026-12-18',
    items: ['Sticker-Töne bleiben beim Kopieren, Sichern und erneuten Bearbeiten erhalten.'],
  },
  {
    id: 146,
    date: '2026-12-18',
    items: ['Sticker mit Ton als Video teilen; Telegram-Sticker bleiben ohne Ton.'],
  },
  {
    id: 147,
    date: '2026-12-18',
    items: [
      'Sticker-Packs funktionieren auch mit WhatsApp Business, dort ohne Ton.',
      'Tondateien werden besser geprüft und nach WhatsApp-Updates neu gemeldet.',
    ],
  },
  {
    id: 148,
    date: '2026-12-18',
    items: ['Sticker-Töne werden kompatibler gespeichert; vorhandene Töne werden repariert.'],
  },
  {
    id: 149,
    date: '2026-12-18',
    items: ['Stumme Videos und GIFs zeigen beim Trimmen nur die Bildspur.'],
  },
  {
    id: 150,
    date: '2026-12-19',
    items: [
      'Tabs und Navigation folgen dem Finger direkter, auch beim Abbrechen.',
      'Dialoge, Sheets, Regler und Großansicht reagieren verlässlicher.',
      'Speichern startet sofort; die Animation läuft gleichzeitig.',
    ],
  },
  {
    id: 151,
    date: '2026-12-19',
    items: ['Galerie startet direkt im gewählten Raster und blendet Vorschaubilder weich ein.'],
  },
  {
    id: 152,
    date: '2026-12-19',
    items: [
      'Galerie scrollt deutlich flüssiger, auch bei vielen neuen Bildern.',
      'Ruhiger Fokus-Zoom und schärfere Kacheln mit dezenten Ecken.',
    ],
  },
  {
    id: 153,
    date: '2026-12-19',
    items: [
      'Galerie, Alle Sticker und Packs teilen jetzt einheitliche Abstände und Ecken.',
      'Die untere Navigationsleiste hebt sich mit sanftem Verlauf und Schatten ab.',
    ],
  },
  {
    id: 154,
    date: '2026-12-20',
    items: ['Leere Bildecken werden auch bei kontrastarmen Bildrändern erkannt.'],
  },
  {
    id: 155,
    date: '2026-12-20',
    items: ['Filter in Galerie und Packs haben jetzt die kompakte Form aus dem Editor.'],
  },
  {
    id: 156,
    date: '2026-12-20',
    items: ['Die Einstellungsübersicht ist kompakter und ohne Scrollen bedienbar.'],
  },
  {
    id: 157,
    date: '2026-12-20',
    items: ['Kurzanleitungen für dein Handy sind übersichtlicher und einzeln aufklappbar.'],
  },
  {
    id: 158,
    date: '2026-12-20',
    items: [
      'Bei einer Auswahl zeigt die untere Leiste die Aktionen.',
      '„Animation“ erscheint direkt bei 2 bis 10 Fotos.',
    ],
  },
  {
    id: 159,
    date: '2026-12-20',
    items: [
      'Animation: Vorher die Reihenfolge der Fotos prüfen',
      'Fotos lassen sich durch langes Drücken und Ziehen umsortieren',
    ],
  },
  {
    id: 160,
    date: '2026-12-20',
    items: ['Beim Start blitzt die Pack-Liste nicht mehr kurz über der Galerie auf.'],
  },
  {
    id: 161,
    date: '2026-12-20',
    items: ['Im hellen Design sind die Filter in Galerie und Packs wieder gut zu sehen.'],
  },
  {
    id: 162,
    date: '2026-12-20',
    items: ['Die Füllanzeige der Packs zeigt die Zahl wieder ganz, auch bei großer Schrift.'],
  },
  {
    id: 163,
    date: '2026-12-20',
    items: ['Lehnt WhatsApp einen Ton ab, kannst du das Pack ohne Ton hinzufügen.'],
  },
  {
    id: 164,
    date: '2026-12-20',
    items: ['Beim Ändern der Systemschrift bleiben die Einstellungen geöffnet.'],
  },
  {
    id: 165,
    date: '2026-12-20',
    items: [
      'Beim Zuschneiden erscheint das Raster beim Ziehen.',
      'Pack-Karten zeigen Sticker-Vorschau, Anzahl und WhatsApp-Status.',
      'Sticker-Töne lassen sich in der Großansicht abspielen und anhalten.',
    ],
  },
  {
    id: 166,
    date: '2026-12-20',
    items: [
      'Suche, Filter und Sortierung öffnen sich über denselben Knopf.',
      'In der Galerie kannst du nach Dateinamen suchen.',
    ],
  },
  {
    id: 167,
    date: '2026-12-20',
    items: [
      'Pack-Karten zeigen wieder das Vorschau-Raster mit Füllbalken.',
      'Packs haben rechts eine Schnell-Scrollbar; Galerie-Raster läuft weich aus.',
      'Einstellungen nutzen den Platz besser und haben animierte Schiebeschalter.',
    ],
  },
  {
    id: 168,
    date: '2026-12-20',
    items: [
      'Beim Verlassen der App stoppen Tonvorschau, Video und Aufnahme sofort.',
    ],
  },
  {
    id: 169,
    date: '2026-12-20',
    items: [
      'Ecken füllen blendet viel weicher und lässt sich tief bis in die Mitte ziehen.',
    ],
  },
  {
    id: 170,
    date: '2026-12-20',
    items: [
      'Einheitliche Scrollbar wie in der Galerie; im Pack erst ab den Stickern.',
      'Seitliches Wischen in der Galerie wählt nicht mehr versehentlich Bilder aus.',
      'Schnellkacheln in den Einstellungen zeigen wieder große Icons mit Farbwechsel.',
    ],
  },
  {
    id: 171,
    date: '2026-12-20',
    items: [
      'Bessere Kontraste für Texte, Hinweise und Trennlinien in Hell und Dunkel.',
    ],
  },
  {
    id: 172,
    date: '2026-12-20',
    items: [
      'Auswahl-Menüs klappen flüssig direkt in der unteren Navigationsleiste auf.',
      'Im geöffneten Pack läuft die Scrollbar exakt auf Höhe der Sticker.',
    ],
  },
  {
    id: 173,
    date: '2026-12-20',
    items: [
      'Hinweise beim Aktualisieren erscheinen als moderne Status-Pille oben.',
      'Einheitliche konzentrische Eckenrundungen in der gesamten App.',
    ],
  },
  {
    id: 174,
    date: '2026-12-20',
    items: [
      'Status-Hinweise blenden ruhig ohne Nachfedern in App-Farben ein.',
      'Die seitliche Scrollbar reagiert beim Ziehen direkt und flüssig.',
      'Einstellungen sind klarer in Gruppen mit Icon-Badges gegliedert.',
    ],
  },
  {
    id: 175,
    date: '2026-12-21',
    items: [
      'Alle Homescreen-Widgets sind frei skalierbar und im Design anpassbar.',
      'Neue Widgets: Sticker-Statistik mit Diagrammen und großer Schnellstart-Button.',
      'Animiertes Sticker-Karussell und Puls-Ring bei aktivem Sticker-Magnet.',
    ],
  },
  {
    id: 176,
    date: '2026-12-21',
    items: [
      'Wechselnde Icons drehen und blenden sanft an derselben Stelle um.',
      'Zähler, Auswahl-Häkchen, Schalter und Sync-Knöpfe reagieren flüssig.',
    ],
  },
  {
    id: 177,
    date: '2026-12-21',
    items: [
      'Neues Slideshow-Widget für alle Sticker, bestimmte Packs oder Einzelsticker.',
      'Widgets sind größer, vollflächig, stapelbar und mit Magnet-Symbolen gestaltet.',
      'Eigene Farben, Rundungen, Deckkraft und genauere Statistiken im Widget-Setup.',
    ],
  },
  {
    id: 178,
    date: '2026-12-21',
    items: [
      'Beim Einschalten dreht sich der Sticker-Magnet und saugt die Schrift ein.',
      'Solange er an ist, fliegen kleine Teilchen in den Magneten – auch im Widget.',
    ],
  },
  {
    id: 179,
    date: '2026-12-21',
    items: [
      'Statistik-Widget: große Zahlen rollen durch, Teilchen fliegen hinein.',
      'Slideshow wechselt als Magnet oder Stapel, Bruchstücke fliegen mit.',
      'Knöpfe ziehen Teilchen an, neue Sticker schieben die anderen weiter.',
    ],
  },
  {
    id: 180,
    date: '2026-12-21',
    items: [
      'Widgets mit verständlichen Vorschauen und drei eigenen Schnellstarts.',
      'Widget-Farben selbst wählen und Rundung sowie Deckkraft stufenlos ändern.',
      'Statistik und Sticker-Ansichten bleiben fest oder wechseln nach Wunsch.',
    ],
  },
  {
    id: 181,
    date: '2026-12-21',
    items: [
      'Sticker-Magnet mit Welle, Auswahlleiste gleitet, neue Aufnahmen wegwischbar.',
      'Bilder wachsen in den Editor, Freistellen hebt das Motiv, Vorschau mit Glanz.',
      'Sticker-Stapel fächern auf, Ton-Schloss und WhatsApp-Schritte reagieren weich.',
    ],
  },
  {
    id: 182,
    date: '2026-12-25',
    items: [
      'Trimmen findet genau einen Durchlauf eines GIFs viel zuverlässiger.',
      'Das klappt jetzt auch bei GIF-Dateien mit mehreren Durchläufen.',
    ],
  },
  {
    id: 183,
    date: '2026-12-25',
    items: [
      'Ist ein Pack voll, geht es automatisch im Folge-Pack weiter, etwa „GIFs 2“.',
      'Ein neues Pack ist nach dem Anlegen gleich ausgewählt.',
      'Die Pack-Auswahl beim Speichern zeigt ruhige Standbilder und ruckelt weniger.',
    ],
  },
  {
    id: 184,
    date: '2026-12-25',
    items: [
      'Bild und Ton sind im Sticker gleich lang und laufen nicht mehr auseinander.',
      'Ton, der im Video später beginnt, bleibt an seiner Stelle.',
    ],
  },
  {
    id: 185,
    date: '2026-12-25',
    items: [
      'Die Vorschau spielt Bild und Ton gemeinsam ab, auch rückwärts und hin und her.',
      'Beim Ziehen in der Zeitleiste ist der Ton still und setzt danach passend ein.',
    ],
  },
  {
    id: 186,
    date: '2026-12-25',
    items: [
      'Trimmen ist neu geordnet: zwei Tabs „Zeitleiste“ und „Ton“ mit größeren Knöpfen.',
      '„1 Durchlauf“ zeigt alle Wiederholungen eines GIFs, „Naht prüfen“ den Übergang.',
      '„Einpassen“ macht eigenen Ton genau so lang wie den Sticker.',
    ],
  },
  {
    id: 187,
    date: '2026-12-25',
    items: [
      'Im Raster füllt der Mülleimer den freien Platz neben dem letzten Pack.',
      'Nach dem Löschen wird die untere Leiste kurz zu „Rückgängig“.',
    ],
  },
  {
    id: 188,
    date: '2026-12-25',
    items: [
      'Pack wählen, erstellen und an WhatsApp geben: alles auf einem Bildschirm.',
      'Beim Erstellen zeigt eine Welle aus Punkten, wie weit der Sticker ist.',
      'Packs mit großen Bildern, Filter „Mit Platz“ und Suche.',
    ],
  },
  {
    id: 189,
    date: '2026-12-25',
    items: [
      'Der Tab „Ton“ ist neu: große Flächen für Datei und Aufnahme, klare Knöpfe.',
      'Beim Aufnehmen füllt sich die Tonspur in der Zeit, die dein Sticker dauert.',
      'Neue Klänge: „Stimme klar“, „Echo“, „Telefon“ und „Roboter“.',
    ],
  },
  {
    id: 190,
    date: '2026-12-25',
    items: [
      'Neu unter Trimmen: „Kurven“ macht Teile des Stickers schneller oder langsamer.',
      'Auf der Tonspur stellst du die Lautstärke für jede Stelle einzeln ein.',
      'Tippen setzt einen Punkt, lange drücken wechselt zwischen weich und hart.',
    ],
  },
  {
    id: 191,
    date: '2026-12-25',
    items: [
      '„Zum Pack“ ohne Ruckler: Der neue Sticker fliegt direkt auf seinen Platz.',
      'Nach dem Bearbeiten steht die Galerie wieder dort, wo du warst.',
    ],
  },
  {
    id: 192,
    date: '2026-12-25',
    items: [
      'Freistellen neu: Tippe im Bild an, was bleiben soll. Auch einzelne Motive.',
      '„Behalten“ und „Entfernen“ wirken sofort beim Malen, mit Lupe und Zoom.',
      'Sauberere Kanten ohne Farbreste, und der Hintergrund löst sich in Punkte auf.',
    ],
  },
  {
    id: 193,
    date: '2026-12-25',
    items: [
      'Ton bei Bildern sieht jetzt aus und funktioniert wie bei Videos und GIFs.',
      'Neu bei Bildern: „Stimme klar“, Echo, Telefon, Roboter und die Lautstärke-Kurve.',
    ],
  },
  {
    id: 194,
    date: '2026-12-25',
    items: [
      'Die App braucht beim Bearbeiten von Bildern deutlich weniger Speicher.',
      'Der Fehlerbericht hält jetzt auch fest, wenn sich die App plötzlich schließt.',
    ],
  },
  {
    id: 195,
    date: '2026-12-25',
    items: [
      'Stürzt beim Freistellen die Motiverkennung ab, bleibt die App jetzt offen.',
      'Die Motiverkennung versucht es dann von selbst noch einmal.',
    ],
  },
  {
    id: 196,
    date: '2026-12-25',
    items: [
      'Aufnahme startet sofort: kurz tippen für freihändig oder gedrückt halten.',
      'Das Mikrofon bewegt sich mit deiner Stimme, der Hinweis beim Aufnehmen ist weg.',
    ],
  },
  {
    id: 197,
    date: '2026-12-25',
    items: [
      'Ton aufnehmen: beim Halten nach links zum Löschen, nach rechts für freihändig.',
      'Nach der Aufnahme entscheidest du: anhören, löschen oder übernehmen.',
    ],
  },
  {
    id: 198,
    date: '2026-12-26',
    items: [
      'Untere Leiste: Die Auswahl fließt wie ein magnetischer Tropfen zum anderen Tab.',
      'Beim Aufprall läuft eine leise Welle durch die Leiste, mit spürbarem Klick.',
    ],
  },
  {
    id: 199,
    date: '2026-12-26',
    items: [
      'Sticker-Magnet geht nach Handy-Neustart und App-Update von selbst wieder an.',
      'Mehrere schnelle Screenshots: Alle landen unter den neuen Aufnahmen.',
      'Mülleimer fragt vor dem endgültigen Löschen, „Leeren“ lässt sich zurücknehmen.',
    ],
  },
  {
    id: 200,
    date: '2026-12-26',
    items: [
      'Ein Aussehen: Gewähltes ist überall dunkel, Löschen überall rot.',
      '„Mein Stil“ zeigt seine Einstellungen jetzt in Karten.',
      'Den Editor verlässt du jetzt mit dem Pfeil oben links.',
    ],
  },
  {
    id: 201,
    date: '2026-12-26',
    items: [
      'Eine Sprache: Gleiches heißt jetzt überall in der App gleich.',
      'Fehlermeldungen sagen, was nicht geklappt hat und was du tun kannst.',
    ],
  },
  {
    id: 202,
    date: '2026-12-26',
    items: [
      'Lesbar für alle: Schrift auf orangen Knöpfen ist jetzt dunkel.',
      'Knöpfe und Farben im Editor triffst du leichter, sie sehen aus wie vorher.',
      'Vorlesen (TalkBack) nennt Schalter, Titel und Sticker beim Namen.',
    ],
  },
  {
    id: 203,
    date: '2026-12-26',
    items: [
      'Menüs steigen von unten auf, Menüs und Rückfragen sind schneller da.',
      '„Rückgängig“ bleibt überall 4 Sekunden stehen.',
      'Kurze Hinweise erscheinen über der unteren Leiste und bleiben länger lesbar.',
    ],
  },
  {
    id: 204,
    date: '2026-12-26',
    items: [
      'Untere Leiste: Die Markierung fließt jetzt glatt hinüber, ohne Zacken.',
      'Pack-Liste und Alle Sticker schieben sich nebeneinander, nichts blitzt durch.',
      'Weiße Knöpfe oben, und Bilder laufen sauber unter dem orangen Kopf durch.',
    ],
  },
  {
    id: 205,
    date: '2026-12-26',
    items: [
      'Freistellen: Beim Malen siehst du Strich, Ergebnis und Kontur sofort, ohne Lupe.',
      'Orange bleibt, Rot kommt weg. Zum Zoomen einfach zwei Finger nehmen.',
      'Stellst du die Größe ein, erscheint der Stift in echter Größe im Bild.',
    ],
  },
  {
    id: 206,
    date: '2026-12-26',
    items: ['Das Plus oben ist kräftiger, und der eingeschaltete Magnet ist jetzt weiß.'],
  },
  {
    id: 207,
    date: '2026-12-26',
    items: [
      'Kommt beim Bearbeiten ein neues Bild an, fragt die App, bevor sie es öffnet.',
      'Nach dem Speichern weiter bearbeiten: kein doppelter Sticker mehr.',
      'Fertige Aufnahmen verschwinden von selbst, offene bleiben liegen.',
    ],
  },
  {
    id: 208,
    date: '2026-12-26',
    items: [
      'Pack-Liste: Du siehst sofort, wie viele neue Sticker in WhatsApp noch fehlen.',
      'Leere Packs gehen erst zu WhatsApp, wenn ein Sticker drin ist.',
      'Hast du nur einzelne Fotos freigegeben, sagt die App, was deshalb fehlt.',
    ],
  },
  {
    id: 209,
    date: '2026-12-26',
    items: [
      'Große Schrift am Handy: Wörter auf Knöpfen werden nicht mehr abgeschnitten.',
      'Geteilter Bildschirm: Im Editor bleibt dein Bild zu sehen, Werkzeuge auf Tipp.',
    ],
  },
  {
    id: 210,
    date: '2026-12-27',
    items: ['Willkommen bei Version 1: Die Zählung beginnt neu, deine Sticker bleiben.'],
  },
  {
    id: 211,
    date: '2026-12-30',
    items: [
      'Trimmen neu: Bild und Ton als ein Block, die Griffe folgen dem Finger überall.',
      '„Feinschnitt“ stellt jeden Griff Bild für Bild ein, „Ablauf“ die Richtung.',
      'Ein gelöster Ton bleibt immer im gekürzten Clip und wird mit gekürzt.',
    ],
  },
  {
    id: 212,
    date: '2026-12-30',
    items: [
      'Aufnahmen: Die App nimmt das GIF in den Kommentaren statt des Videos oben.',
      'Falscher Bereich? Tippe auf den gestrichelten Rahmen oder nochmal auf „Auto“.',
      'Ein Durchlauf wird auch gefunden, wenn vorher anderes zu sehen ist.',
    ],
  },
  {
    id: 213,
    date: '2026-12-31',
    items: [
      'Editor schließen: Dein Bild fliegt zurück an seinen Platz in der Galerie.',
      'Packs öffnen und schließen ohne abgeschnittene Seite und ohne leere Karte.',
      'Nach dem Bearbeiten bist du wieder genau dort, wo du vorher warst.',
    ],
  },
  {
    id: 214,
    date: '2026-12-31',
    items: ['Galerie: Die Auswahl läuft nicht mehr allein weiter, wenn du die App verlässt.'],
  },
  {
    id: 215,
    date: '2026-12-31',
    items: [
      'Galerie: Die Filter oben bleiben beim Zoomen stehen, statt zu springen.',
      'Beim Verkleinern entsteht oben keine leere Fläche mehr.',
      'Das Bild unter deinen Fingern bleibt beim Zoomen zuverlässig an seinem Platz.',
    ],
  },
  {
    id: 216,
    date: '2026-12-31',
    items: [
      'Neu: Such dir die Farbe der App aus, unter Einstellungen › Aussehen.',
      'Zur Wahl stehen Orange, Pink, Nachtblau, Waldgrün und Graphit.',
      'Hintergrund und Leisten passen sich an, bei Orange bleibt alles grau.',
    ],
  },
  {
    id: 217,
    date: '2026-12-31',
    items: [
      'Neu: Jedes Widget bekommt auf Wunsch seine eigene Farbe.',
      'Du findest alle Widgets unter Einstellungen › Aussehen und Vibration.',
      'Ohne eigene Wahl nimmt ein Widget die Farbe der App.',
    ],
  },
  {
    id: 218,
    date: '2027-01-01',
    items: [
      'Alle Symbole passen jetzt zusammen: gleiche Linien, gleiche Rundungen.',
      'Neuer Magnet, neues Plus: in der App, den Widgets und der Kachel.',
      'Unten ist nur das Symbol des offenen Tabs gefüllt.',
    ],
  },
];
