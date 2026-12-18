<!-- Beschreibt den sparsamen Ablauf für UI- und UX-Verbesserungen in Instant Sticker mit T3. -->

# UI und UX in T3

Instant Sticker soll leichter zu bedienen sein und alle bestehenden Funktionen behalten. Eine Änderung darf einen Knopf, ein Werkzeug oder einen Schritt neu anordnen. Der neue Weg muss für bestehende und neue Nutzer funktionieren. Ein Arbeitspaket beschreibt deshalb eine konkrete Nutzeraufgabe, die betroffenen Zustände und die Funktionen, die weiterhin erreichbar sein müssen.

## Rollen auf dem Tower-PC

| In T3 | Geeignet für | Übergabe |
| --- | --- | --- |
| **Codex** | Bestätigte Änderung umsetzen, fokussierte Tests ausführen, PR vorbereiten | Issue, Basis-Commit, relevante Dateien, Akzeptanzfälle |
| **Claude** | Eine offene Bedienfrage klären oder bei einer größeren Änderung einen schwierigen Ablauf gegenprüfen | Nutzeraufgabe, aktueller Screenshot, konkrete Frage, betroffener Abschnitt der Designregeln |
| **Antigravity** | Bei Bedarf einen gezielten visuellen Vergleich in Hell/Dunkel oder Handy/Tablet machen | Zwei Bilder vom gleichen Zustand, erwartetes Verhalten, höchstens drei konkrete Prüfpunkte |

Das ist eine Startaufteilung. Für ein entschiedenes Issue reicht üblicherweise Codex. Für eine offene Designfrage reicht zunächst Claude. Antigravity kommt dazu, wenn ein visueller Vergleich die Entscheidung ändern kann. Für klare Änderungen genügt die Standardeinstellung in T3. Mehr Denkzeit lohnt sich bei offenen Wechselwirkungen zwischen Editor, Speicherung und Export. Bei erreichtem Limit kann ein anderer Anbieter mit der letzten Übergabe übernehmen, sobald die vorherige Sitzung ihre Arbeit am Branch beendet hat.

## Ein Arbeitspaket in T3

1. **Vorhandenen Stand nutzen.** GitHub-Issue und den betroffenen Eintrag in [Soll-Stand](soll/README.md) prüfen. Im T3-Auftrag Issue, Basis-Commit und wenige Einstiegspunkte nennen. Liegt die Entscheidung fest, direkt mit der Umsetzung beauftragen.
2. **Offene Fragen sichtbar machen.** Einen betroffenen Zustand mit der [Design-Referenz](../../tools/design-ref/README.md) aus dem aktuellen Code aufnehmen. Bei einer offenen Designentscheidung zwei klar unterscheidbare Varianten auf demselben Screenshot vergleichen und die Wahl im bestehenden Issue festhalten. Android-Gesten, Tastatur, Ton und WhatsApp auf Android prüfen, soweit sie vom Auftrag betroffen sind.
3. **Klein bauen.** Ein Anbieter bearbeitet einen Branch für ein Thema. Betroffene Jest-Tests beim Entwickeln laufen lassen. Vor dem PR gelten die Projektchecks aus [AGENTS.md](../../AGENTS.md). Vorher/Nachher mit derselben Beispieldatei, demselben Zustand und derselben Bildschirmgröße aufnehmen.
4. **Gezielt abnehmen.** Den geänderten Weg, den Rückweg und einen relevanten Randfall durchspielen. Aufklappbare Funktionen auch nach dem Wechsel oder Zurück finden. Bei einem zweiten Anbieter nur den konkreten Prüfschritt weitergeben. Bei Fehlern reichen der konkrete Repro oder der fehlgeschlagene Test mit der relevanten Ausgabe.

Für den Einstieg in den Code nach Dateinamen oder Symbol suchen. Die [Code-Karte](../Code-Karte.md) eignet sich als Nachschlagewerk für Treffer. Entscheidungsstand und Prüfergebnis im Issue oder PR festhalten, damit eine neue T3-Sitzung ohne alten Chat starten kann.

### Kurzer Startauftrag

```text
Issue und Basis-Commit: …
Nutzeraufgabe und beobachtetes Problem: …
Bestätigte Änderung oder eine offene Entscheidungsfrage: …
Relevante Dateien und Ist-/Soll-Bilder: …
Weiterhin erreichbare Funktionen: …
Abnahme mit klaren Zuständen: …
```

Für eine Übergabe reichen der letzte Commit, die getroffene Entscheidung, die geänderten Dateien und der nächste konkrete Prüfpunkt. Nach den ersten zwei Aufgaben je Aufgabe Sitzungszahl, Korrekturschleifen und Befunde aus einem Zweitcheck vergleichen. Falls T3 oder der Anbieter den Verbrauch je Aufgabe zeigt, diesen ebenfalls festhalten. Sonst reicht die aktive Arbeitszeit als Anhaltspunkt.

## Reihenfolge für Instant Sticker

### 1. Pilot: Trimmen eines stummen Mediums

[#366](https://github.com/FlorianFriebe/instant-sticker/issues/366) enthält die bestätigte Entscheidung für diesen Pilot. Einstieg sind [TrimTools](../../src/components/EditorScreen/trim/TrimTools.tsx) und bei Bedarf [TrimStrip](../../src/components/EditorScreen/trim/TrimStrip.tsx). Der Pilot ist klein genug für einen Codex-Auftrag.

- Ein GIF oder eine stumme Bildschirmaufnahme zeigt beim Trimmen nur die Videospur, solange „Aus“ gewählt ist.
- „Datei“ und „Aufnahme“ bleiben erreichbar. Nach Auswahl eines Tons erscheint die Tonspur. Zurück auf „Aus“ zeigt wieder die einzelne Videospur.
- Ein Video mit Originalton behält die Bedienung aus dem Ist-Stand. Die Höhe des Werkzeugbereichs bleibt bei allen Wechseln gleich.
- Vergleich auf dem Handy und den betroffenen Tablet-Layouts prüfen. Mit [ToolSheet.test.tsx](../../src/__tests__/components/ToolSheet.test.tsx) und [toolBudget.test.ts](../../src/__tests__/toolBudget.test.ts) beginnen und die sichtbaren Zustände separat durchspielen.

### 2. Den Weg vom Bild zum Chat durchspielen

Ein Bild öffnen → zuschneiden → „Fertig“ → Pack wählen → Sticker speichern → in WhatsApp hinzufügen oder aktualisieren. Beim Durchspielen festhalten, ob klar ist, wann der Sticker in der App gespeichert wurde und wann WhatsApp ihn übernommen hat. Das anschließende Öffnen des Packs und die Rückkehr zum Editor gehören zur Prüfung. Erst aus einem reproduzierbaren Befund folgt eine Designaufgabe.

Der Tonpfad hat mit [#365](https://github.com/FlorianFriebe/instant-sticker/issues/365) bereits einen Gerätetest und mit [#368](https://github.com/FlorianFriebe/instant-sticker/issues/368) ein separates Kompatibilitäts-Issue. Für den UX-Rundgang reicht zuerst ein statischer Sticker. WhatsApp-Ton wird auf einem realen Android-Gerät mit dem betroffenen WhatsApp geprüft.

Im Android-Emulator war der statische Export erfolgreich. Zwei konkrete Stellen sind beim Durchspielen aufgefallen.

- **Neues Ziel-Pack.** „Fertig“ → „Neues Pack“ → Name → „Anlegen“ → „Sticker speichern“. Die App legt das Pack an, lässt aber das vorherige Ziel ausgewählt. Der Sticker landet im bisherigen Pack. Beim Gegenversuch mit ausdrücklich ausgewähltem neuem Pack landete der Sticker im gewünschten Pack. Die nächste Entscheidung ist, ob „Anlegen“ das neue Pack in diesem Ablauf gleich als Ziel auswählt.
- **Speichern ohne WhatsApp.** Der Dialog bestätigt, dass der Sticker schon gespeichert ist. „Nur in App speichern“ schließt den Dialog. Eine Beschriftung für das Fortfahren würde klarstellen, dass der Speichervorgang bereits abgeschlossen ist. Die tatsächliche Übernahme in WhatsApp bleibt ein Gerätetest.

### 3. Text, Stift und Sticker auffindbar machen

Auf dem Handy prüfen, ob eine Person ohne Erklärung zu „Stift“ und „Sticker“ findet. Der [aktuelle Editor](../../src/components/EditorScreen/ModeBar.tsx) wechselt durch erneutes Tippen auf den aktiven Tab. Sichtbar zeigen Punkte den Zustand, TalkBack erhält einen Hinweis auf die nächste Funktion. Wenn der Weg stockt, ist das eine konkrete Frage für Claude. Ziel ist eine verständlichere Entdeckung bei vollständig verfügbaren Werkzeugen. Antigravity kann anschließend prüfen, ob die gewählte Darstellung auf kleinem Handy und Tablet verständlich bleibt.

Im Emulator sind Text, Stift und Sticker über diesen Weg erreichbar. Ob der sichtbare Hinweis beim ersten Versuch ausreicht, braucht einen Test mit einer Person, die den Weg noch nicht kennt.
