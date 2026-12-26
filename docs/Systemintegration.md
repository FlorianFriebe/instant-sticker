<!-- Prüfstand der Android-Systemintegration (Teilen, Auswahl, Zwischenablage, Ziehen, Zurück, Edge-to-Edge) für #222. -->
# Android-Systemintegration

Stand 14.12.2026 (#222). Geprüft wurde der Code auf `main`; was nur ein echtes Gerät
zeigen kann, steht unter „Offen“.

| Weg | Stand | Ergebnis der Prüfung |
| --- | --- | --- |
| Teilen an die App | `SEND` (Bild, Video), `SEND_MULTIPLE`, Pack-Dateien per `VIEW`/`SEND` | Vorhanden. Bisher ging eine Datei, die sich nicht kopieren ließ (Speicher voll, Zugriff entzogen), ohne Rückmeldung verloren. Jetzt zeigt die App den Grund (`SharedMediaFailure`), und halb kopierte Dateien bleiben nicht im Cache liegen. |
| Ziehen in die App (Tablet, geteilter Bildschirm) | `MediaDropTarget` am Fenster | Vorhanden, nahm aber nur das erste Element. Mehrere gezogene Bilder oder Videos laufen jetzt wie ein geteilter Stapel: das erste öffnet sich, der Rest wartet unter „Aufnahmen“. |
| Auswahl aus Dateien | `ACTION_GET_CONTENT` mit Mehrfachauswahl | Vorhanden. Die eigene Galerie nutzt `READ_MEDIA_*` samt Teilzugriff (`READ_MEDIA_VISUAL_USER_SELECTED`), weil der Sticker-Magnet neue Bildschirmfotos sehen muss. Der System-Foto-Picker ersetzt das nicht und wird nicht zusätzlich eingebaut. |
| Zwischenablage | „Aus Zwischenablage“ (`useClipboardSticker`) | Vorhanden: Bild, GIF und Video. |
| Teilen aus der App | `StickerShare` über `FileProvider` mit `ClipData` und Leserecht | Vorhanden, Ziel zuerst (WhatsApp, Telegram, Galerie, Andere). |
| Zurück-Geste | `enableOnBackInvokedCallback="false"` | Bewusst aus. React Native hält eine ständig aktive Zurück-Behandlung, die Vorschau-Animation des Systems würde ohnehin nicht erscheinen. Erst mit Gerätetest umstellen. |
| Edge-to-Edge | Kopf, Leisten und Modals rechnen mit den Insets | Vorhanden; die Vorschau im geteilten Fenster wurde in Welle 02 nachgezogen (#224). |
| Berechtigungen | `RECEIVE_BOOT_COMPLETED` für den Magneten | Speicherrechte nur bis API 32, Medienrechte ab API 33, Benachrichtigung, Überlagerung für den Magneten. |

## Offen

- Ziehen mehrerer Elemente aus Samsung-Galerie und Google Fotos auf einem echten Tablet.
- Teilen bei wirklich vollem Speicher auf einem Gerät (der JVM-Test simuliert den Abbruch).
- Ziehen von Stickern **aus** der App in einen Chat: würde mit dem langen Drücken für die Auswahl
  kollidieren und braucht einen eigenen Entwurf.


## Schnell zum Sticker (#324)

Die Einstellungen zeigen zum erkannten Hersteller passende Wege zum App-Start. Die Funktionen und Menüpfade hängen vom Modell und der Systemversion ab. Offizielle Hersteller-Hilfen: [Samsung Seitentaste](https://www.samsung.com/sg/support/mobile-devices/how-to-customise-the-side-button-with-new-features-on-your-galaxy-phone-and-tablet/), [RegiStar](https://galaxystore.samsung.com/detail/com.samsung.android.app.galaxyregistry), [Samsung Modi und Routinen](https://www.samsung.com/de/support/mobile-devices/modi-und-routinen/), [Google Pixel](https://support.google.com/pixelphone/answer/7443425), [Xiaomi](https://www.mi.com/global/support/faq/details/KA-728047/), [OnePlus Bildschirmgesten](https://service.oneplus.com/content/dam/support/user-manuals/en/OnePlus_Android_12_system_introduce_V1.0_20220525.pdf#page=61), [Motorola Schnellstart](https://en-apac.support.motorola.com/app/answers/detail/a_id/186835/).

### Sticker-Magnet: bleibt an

Die App merkt sich, ob der Magnet eingeschaltet wurde (`OverlayPrefs.isMagnetWanted`). Nach einem Neustart des Handys,
nach einem App-Update und beim Öffnen der App startet er dann wieder (`MagnetRestart`). Geht das nicht, sagt es eine
Benachrichtigung. Ausgeschaltet bleibt ausgeschaltet. Nach „Beenden erzwingen“ läuft er erst wieder, wenn die App
geöffnet wird. Bei mehreren neuen Aufnahmen auf einmal kommen alle unter „Aufnahmen“, angeboten wird die neueste
(`MagnetScan`); was sich nicht übernehmen lässt, wird bis zu dreimal versucht und steht im Fehlerbericht.

### Sticker-Magnet: Ton übernehmen

Bei Bildschirmaufnahmen wird der Originalton im Editor standardmäßig übernommen.
Unter **Einstellungen › Sticker-Magnet** lässt sich dies abschalten; der Ton bleibt im Editor
auf Wunsch manuell auswählbar. Express-Magnet speichert Bildschirmaufnahmen als animierte
Sticker mit dem Ton des gewählten Ausschnitts, wenn die Einstellung aktiv ist.
