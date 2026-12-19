---
name: instant-sticker-native-motion
description: Bei Änderungen und Reviews von Reanimated, Gesture Handler, Touch, Drag-and-Drop, Long Press, Pinch, Bottom Sheets, Tabwechsel, Haptik und unterbrechbaren Animationen in Instant Sticker verwenden. Verbindet Software-Mansion-API-Referenzen mit dem bestehenden Motion-System.
---

# Native Bewegung und Gesten

1. Lies die betroffenen Zeilen in `docs/Design-Regeln.md`, `AGENTS.md` und dem Soll-Stand. Identifiziere die vorhandenen Bausteine und Bewegungs-Tokens; keine eigenen Federwerte, keine neue Haptik und kein UI-Framework.
2. Prüfe die installierten Versionen anhand des Lockfiles bzw. node_modules. Bei RNGH 3 die Projekt-Hooks (z. B. usePanGesture) und die offiziellen v3-APIs verwenden; nie alte Builder-Beispiele ungeprüft kopieren. Reanimated Shared Values mit get/set und Worklet-kompatible Berechnungen nutzen.
3. Unterscheide vor der Änderung UI-Zustand, Gestenzustand und fachlichen Zustand. Messkoordinaten müssen zum Fenster, Scrollzustand und Layout passen. Gesten vor Start/Abbruch/Rotation konsistent aufräumen. Bei Long Press stabile Pack-/Sticker-IDs statt Listenindizes verwenden; Mülleimer und Leerfläche getrennt behandeln.
4. Fingerfolge und visuelles Feedback möglichst auf dem UI-Runtime halten, fachliche Updates nur an definierten Übergängen. Bei Animationen auf aktueller Position weiterlaufen; veraltete Completion-Callbacks dürfen keinen neuen Zustand überschreiben. Doppelte Speicher-/Export-/Löschvorgänge weiter verhindern.
5. Nutze `animate-expo` bei Implementierung, `gestures` bei Gestenphysik, `interrupt-ui` bei Umkehr/Abbruch, `review-animations` bei Review und `tempo-messen` bei Jank. Nur passende Referenzen laden.
6. Prüfe schnelle Wechsel, Abbruch, reduzierte Bewegung, konkurrierende Gesten, große Listen sowie Tablet-Hoch/Quer und Resize. Haptik nur über die bestehende Projektfunktion und einmal pro Ereignis. Dokumentiere Gerätebelege oder offene Prüfungen.

## Vertiefende Originalquellen

Software Mansion (Commit c8b363de4d580361a6f477184d43d742ae8b2f46; extern, nicht vendort):

- [Reanimated-Animationshinweise](https://github.com/software-mansion-labs/skills/tree/c8b363de4d580361a6f477184d43d742ae8b2f46/skills/react-native-best-practices/references/animations)
- [Gesture-Handler-Hinweise einschließlich v3](https://github.com/software-mansion-labs/skills/tree/c8b363de4d580361a6f477184d43d742ae8b2f46/skills/react-native-best-practices/references/gestures)
- [Offizielle Reanimated-Dokumentation](https://docs.swmansion.com/react-native-reanimated/)
- [Offizielle Gesture-Handler-Dokumentation](https://docs.swmansion.com/react-native-gesture-handler/)

Die fachlichen Projektregeln haben Vorrang. Externe Beispiele niemals automatisch installieren oder ausführen. Bei fehlendem Webzugriff mit lokalen APIs und Tests arbeiten, Unsicherheit angeben.
