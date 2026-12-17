<!-- Dokumentiert Herkunft und Android-Anwendung der projektlokalen Design-Engineering-Skills. -->
# Design Engineering

Die Design-Engineering-Skills stehen in `.agents/skills/` für Codex und spiegelgleich in `.claude/skills/`
für Claude Code. Nach einem Neustart der jeweiligen Sitzung sind sie im Projekt auffindbar.
Die Verzeichnisse enthalten die Upstream-Texte samt Begleitdateien und MIT-Lizenz.
Ein Hinweis in jeder Upstream-`SKILL.md` benennt den Vorrang der Android-Projektregeln.

Quelle ist [emilkowalski/skills am Commit 8660acef](https://github.com/emilkowalski/skills/tree/8660acef2380863cd8a6f40febd208e4f396d0d2/skills).
Der vollständige Commit `8660acef2380863cd8a6f40febd208e4f396d0d2` ist der Versionsbezug.
Die [MIT-Lizenz](https://github.com/emilkowalski/skills/blob/8660acef2380863cd8a6f40febd208e4f396d0d2/LICENSE)
ist in jedem Skill enthalten.

| Skill | Verwendung in Instant Sticker |
| --- | --- |
| `animate-expo` | Native Animationsentscheidungen für Expo SDK 58. Beispiele auf Gesture Handler v3, Shared Values und Projekt-Haptik übertragen. |
| `gestures` | Fingerverfolgung, Übergabe an Federn, Einrasten und Abbruch. Web-Beispiele als Orientierung lesen. |
| `animation-performance` | Framebudget, Layoutkosten und Priorität für Transform und Deckkraft. Android- und RN-Werkzeuge zur Messung einsetzen. |
| `emil-design-eng` | Druckzustände und Interaktionsdetails im Rahmen der vorhandenen Bausteine prüfen. |
| `review-animations` | Bewegungsabläufe und reduzierte Bewegung gezielt überprüfen. In Claude Code ausdrücklich aufrufen. |
| `break-ui` | Lange Namen, leere Listen, Emojis, große Schrift und kleine Fenster mit synthetischen Testdaten prüfen. |

Die Kompatibilität der Prinzipien wurde gegen die Projektregeln und die
[Expo-SDK-58-Referenz](https://docs.expo.dev/versions/v58.0.0/) geprüft.
Beispiele für Web, Routing, Haptik und Testoberflächen bedürfen der Übertragung gemäß
[Design-Regeln](Design-Regeln.md). Die Installation selbst besteht aus Markdown und Lizenztexten.

Bei Updates den gewünschten Commit prüfen, die Android-Hinweise übernehmen und die beiden
Skill-Verzeichnisse dateiweise vergleichen.

## Weitere Skills (#326)

Alle acht Upstream-Skills werden samt Begleitdateien und MIT-Lizenz in beiden Skill-Verzeichnissen geführt.

| Quelle und Commit | Skills |
| --- | --- |
| [Expo c97d6a84](https://github.com/expo/skills/tree/c97d6a84c8aac50ce6ba7a61749bccdacfdbfe60/plugins/expo/skills) | expo-animation, expo-native-ui, expo-design-system, expo-upgrade, expo-module |
| [Callstack 59e9d174](https://github.com/callstackincubator/agent-skills/tree/59e9d17446a248b21d86f078fcd0bd2d36db1ca4/skills) | react-native-best-practices |
| [Callstack 86237e49](https://github.com/callstackincubator/agent-device/tree/86237e492cb7fcf933cd3e0966ac6e6840efc978/skills) | agent-device, dogfood |

Die lokalen Skills design-runde, issue-schreiben, feinschliff-pruefen und tempo-messen beschreiben den Projektablauf von der Design-Entscheidung bis zur Messung und Qualitätsprüfung.
