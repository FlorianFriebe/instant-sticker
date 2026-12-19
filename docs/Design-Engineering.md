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

## Ergänzungen: Native Entwicklung, Tests und adaptive UI (19.12.2026)

Die folgenden Skills werden gezielt ergänzt, nicht die vorhandenen 23 ersetzt. Die projektangepassten Eintrittsdateien enthalten einen Hinweis auf den unveränderten Projektvorrang und die festgelegte Upstream-Version. Upstream-Beispiele sind keine Freigabe zur Ausführung. Alle neuen Ordner werden in beiden Agent-Verzeichnissen vollständig gespiegelt.

| Quelle (fixierter Commit) | Skills | Lizenz |
| --- | --- | --- |
| [Emil Kowalski 82d613b](https://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills) | `interrupt-ui`, `choreograph` | MIT |
| [Callstack/RNTL e2d987e](https://github.com/callstack/react-native-testing-library/tree/e2d987e3a7bdd16ce906efb9173b415ab06fcaa1/skills/react-native-testing) | `react-native-testing` einschließlich Referenzen v13/v14 | MIT |
| [Chris Banes 06cbf3a](https://github.com/chrisbanes/skills/tree/06cbf3a37d57a55b7e45ed9ddcd8bfa878646dc1/skills) | `kotlin-concurrency-and-flow`, `kotlin-api-design` | Apache-2.0 |
| [Google Android 8e780ad](https://github.com/android/skills/tree/8e780adf75c24cefcd8d0f239c4b9cd0a4227724) | `anr-audit-and-fix`, `android-intent-security`, `android-permissions-security` | Apache-2.0 |
| [Superpowers 522986d](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195/skills) | `systematic-debugging`, `verification-before-completion` | MIT |

Die Skill-Texte und erforderlichen Markdown-Referenzen liegen lokal vor. Optionale ausführbare Debugging-Beispiele von Superpowers sind bewusst nicht enthalten, sondern bei Bedarf über den festgelegten Upstream-Commit erreichbar. Nicht installierte Chris-Banes-Nachbarskills werden als externe Links geführt; für Gradle gelten die bestehenden Projektbefehle. Lizenztexte bleiben in jedem übernommenen Skill erhalten. Änderungen an den Eintrittsdateien und Referenzlinks sind projektbezogene Anpassungen.

Eigene Skills:

- `instant-sticker-native-motion`: Reanimated 4, RNGH 3, Gestenabbruch und Haptik. Verlinkt [Software Mansion c8b363d](https://github.com/software-mansion-labs/skills/tree/c8b363de4d580361a6f477184d43d742ae8b2f46), dessen Repository ohne eindeutige Lizenz nicht vendort wird. Keine Namenskollision mit Callstacks `react-native-best-practices`.
- `instant-sticker-adaptive-qa`: Layoutvarianten, Gestenkoordinaten, TalkBack, visuelle Abnahme, reale Geräteprüfung.
- `instant-sticker-media-safety`: Medienverarbeitung, Preview/Export, Ressourcen, Abbruch, native Verträge und Persistenz.

Die Trigger-Tabelle in [AGENTS.md](../AGENTS.md#skill-auswahl-für-alle-agents-verbindlich) ist verbindlich für alle beteiligten Agents. Nur aufgabenrelevante Skills werden geladen. Die Erweiterung installiert keine npm-/Gradle-Abhängigkeiten und startet keine externen Tools. Die Auswahl wurde anhand des vorhandenen Skill-Bestands getroffen; sie ist noch nicht durch eine neue Android-Laufzeitmessung validiert.
