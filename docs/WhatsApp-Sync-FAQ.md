# WhatsApp-Sync & FAQ

## Wie erscheinen neue Sticker garantiert in WhatsApp?

WhatsApp liest Drittanbieter-Sticker über eine offizielle Android-Schnittstelle (`StickerContentProvider`). Dabei gelten zwei einfache Schritte:

1. **Einmalig pro neuem Pack:**
   * Nach dem Speichern deines ersten Stickers in einem neuen Pack öffnet sich automatisch der WhatsApp-Dialog **„Möchtest du dieses Sticker-Pack hinzufügen?“** → auf **Hinzufügen** tippen.
   * Im Tab **Packs** springt der Live-Status direkt auf **🟢 Aktiv**.
2. **Bei jedem weiteren Sticker im selben Pack:**
   * Der Sticker wird gespeichert und die Pack-Version (`image_data_version`) automatisch erhöht.
   * **Falls WhatsApp den neuen Sticker im offenen Chat nicht sofort anzeigt:** Tippe im WhatsApp-Sticker-Menü rechts kurz auf das **`+`**-Symbol (*Meine Sticker*). Dadurch lädt WhatsApp das Pack sofort frisch nach.

---

## Warum sind Bilder und GIFs in getrennten Packs?
WhatsApp verbietet technisch das Mischen von statischen und animierten Stickern im selben Pack. **Instant Sticker** verwaltet deshalb automatisch getrennte Packs (z. B. `Schnell-Sticker` für Bilder und `Schnell-GIFs` für animierte Sticker).

## Warum funktionieren Packs schon ab Sticker #1?
WhatsApp verlangt mindestens **3** und maximal **30** Sticker pro Pack. Neue Packs starten deshalb intern mit 3 dezenten Platzhaltern, die automatisch durch deine ersten 3 eigenen Memes ersetzt werden. Ab 30 Stickern legt die App automatisch Pack `#2` an.

## Wie nehme ich meine Packs auf ein neues Handy mit?
Meist von selbst: Die Packs sind Teil der automatischen Android-Sicherung (Google-Backup, bis 25 MB
zusammen). Richtest du ein neues Handy aus dieser Sicherung ein oder installierst die App neu, sind sie
wieder da. Fehlen sie oder ist die Sicherung aus, geht es von Hand:

**Einstellungen → Packs → Alle Packs sichern** speichert alle Packs mit Stickern, Emojis und Pack-Symbol in
einer Datei. Speicher sie z. B. in Google Drive. Auf dem neuen Handy: **Einstellungen → Packs → Packs
wiederherstellen** und die Datei wählen. Die Packs kommen als neue Packs dazu (vorhandene bleiben), danach
fügst du sie in den Packs wieder zu WhatsApp hinzu. Eine einzelne geteilte Pack-Datei (`.stickerpack.zip`)
lässt sich auf dieselbe Weise öffnen.

## Technische WhatsApp-Limits (automatisch eingehalten)
| Eigenschaft | Statischer Sticker | Animierter GIF-Sticker |
| :--- | :--- | :--- |
| **Auflösung** | `512 × 512 px` (transparent gepaddet) | `512 × 512 px` (transparent gepaddet) |
| **Format** | `WebP` | `Animated WebP` (RFC 9649) |
| **Max. Dateigröße** | `≤ 100 KB` (Auto-Optimierung) | `≤ 500 KB` (Auto-FPS & Qualität) |
| **Max. Dauer** | – | `≤ 10 Sekunden` |
| **Pack-Tray-Icon** | `96 × 96 px` PNG (`≤ 50 KB`) | `96 × 96 px` PNG (`≤ 50 KB`) |

## Warum höre ich meinen Sticker-Ton nicht?

WhatsApp unterstützt Sticker-Töne ab Android-Version 2.26.48.10. Bei älteren Versionen
zeigt Instant Sticker einmal pro WhatsApp-Version einen Hinweis an. Der Sticker bleibt
auch ohne Ton nutzbar. Beim Wechsel auf eine Version mit Tonunterstützung werden
Packs mit gültigem Ton einmal neu gemeldet. WhatsApp Business erhält bis zur
Behebung seines Ton-Problems Packs ohne Ton; die Tondateien bleiben in Instant Sticker.
Ist nur WhatsApp Business installiert, erscheint beim Hinzufügen einmal pro Version
ein Hinweis. Neue Sticker-Töne werden als kompatible M4A-Dateien erstellt. Bestehende Android-M4A-Töne
werden vor der WhatsApp-Aktualisierung ohne erneute Audio-Kodierung neu verpackt.
Das ursprüngliche Tonformat wird bei nicht unterstützten Dateien unverändert gelassen.

### Sticker mit Ton sichern und weitergeben

Pack-Dateien, Sicherungen und Drive-Sync enthalten auch die Tondateien. Ältere Sicherungen
ohne Ton können weiterhin eingelesen werden. Beim Kopieren und Wiederherstellen wird
der Ton übernommen. Neu gespeicherte Editor-Projekte behalten zusätzlich die Tonquelle
und die gewählten Einstellungen.
