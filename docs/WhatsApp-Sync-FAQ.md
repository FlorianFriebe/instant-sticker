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

## Technische WhatsApp-Limits (automatisch eingehalten)
| Eigenschaft | Statischer Sticker | Animierter GIF-Sticker |
| :--- | :--- | :--- |
| **Auflösung** | `512 × 512 px` (transparent gepaddet) | `512 × 512 px` (transparent gepaddet) |
| **Format** | `WebP` | `Animated WebP` (RFC 9649) |
| **Max. Dateigröße** | `≤ 100 KB` (Auto-Optimierung) | `≤ 500 KB` (Auto-FPS & Qualität) |
| **Max. Dauer** | – | `≤ 10 Sekunden` |
| **Pack-Tray-Icon** | `96 × 96 px` PNG (`≤ 50 KB`) | `96 × 96 px` PNG (`≤ 50 KB`) |
