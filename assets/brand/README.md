# Marke: Magnet-Icon

Quell-SVGs des App-Icons und der Symbole (Magnet-Layout, Stand 2026-12-09). Alles, was die App zeigt,
ist aus diesen Dateien erzeugt; bei einer Änderung hier die Ausgaben neu erzeugen.

| Ordner | Inhalt | Wird zu |
|---|---|---|
| `app-icon/` | Fertiges Icon hell/dunkel (`magnet-light`, `magnet-dark`, Variante `magnet-light-crisp`), `layers/` = Einzelebenen zum Bearbeiten | `mipmap-*/ic_launcher.webp` (Nacht: `mipmap-night-*`), `assets/icon.png`, `assets/favicon.png` |
| `android/` | Adaptive Icon: Hintergrund und Vordergrund je hell/dunkel, `ic_launcher_monochrome`, `splash_icon` | `mipmap-*/ic_launcher_{background,foreground,round}.webp`, `drawable/ic_launcher_monochrome.xml` (Vektor), `drawable-*/splashscreen_logo.png`, `assets/android-icon-*.png`, `assets/splash-icon.png` |
| `symbols/` | Magnet gefüllt/Umriss (hell/dunkel), runder Knopf, Kachel an/aus, Benachrichtigung | `drawable/ic_magnet.xml`, `ic_magnet_outline.xml`, `ic_stat_magnet.xml`, `ic_widget_catch.xml` (Vektoren), `ic_brand_magnet_*.xml` (Widgets), `StickerFangIcon` in der App |
| `illustrations/` | Leere Galerie, Schnelleinstellungs-Kachel (hell/dunkel) | `assets/images/empty-state-{light,dark}{,@2x,@3x}.png` |

Rastergrößen: adaptive Ebenen 108 dp (mdpi 108 px … xxxhdpi 432 px), Legacy-Icon 48 dp, Splash-Logo 288 dp,
Leere-Galerie-Bild 180 dp breit. Die SVGs mit Weichzeichner (`feGaussianBlur`) gehen nicht als Android-Vektor
und werden deshalb gerastert (z. B. mit `@resvg/resvg-js`), die flachen Symbole sind als Vektor-XML übernommen.

Die Symbole (Stand 2027-01-01) sind nicht mehr dasselbe Bild wie das App-Icon, sondern auf die Icons der App abgestimmt: Raster 256,
gefüllt mit durchsichtiger Fuge zwischen Bügel und Polen, als Linie 24 dick, um 45° gekippt. Die aufrechten Formen stehen in
`StickerFangIcon.tsx`. Nach einer Änderung an `ic_brand_magnet_*.xml` `python tools/widget-motion/generate.py` laufen lassen.
