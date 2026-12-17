---
name: tempo-messen
description: Performance messen, bevor Animationen oder Gesten umgebaut werden.
---

# tempo-messen

1. Beschreibe die reproduzierbare Interaktion, Gerät, Orientierung, Build-Art und Testdaten. Miss den Ist-Stand vor Codeänderungen.
2. Nutze React Profiler im design-ref und Android adb shell dumpsys gfxinfo com.frieb.wasticker reset / framestats für reale Frames. Wiederhole die gleiche Interaktion mehrfach.
3. Finde den Engpass anhand von Renderzahl, Commit-Dauer, UI-Thread, Framezeiten und nativen Aufrufen. Nutze animation-performance und die bestehenden Gestenbausteine.
4. Verschiebe laufende Gesten auf die UI-Thread-Shared-Values; committe fachliche Zustände bei Abschluss. Bewahre Abbruch und Rückgängig.
5. Wiederhole dieselbe Messung nach der Änderung und dokumentiere Vorher/Nachher mit Messmethode und Einschränkungen im PR. Erfinde keine Messwerte.
