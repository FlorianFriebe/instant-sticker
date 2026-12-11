# Stability Sprint – gemeinsame Steuerung

Ausgangscommit: 47ad259d062d01c1c5e3e9adbdc93b69bf17a3e6. Integration ausschließlich auf `sprint/stability`. SP01 (Bootstrap) ist durch diese Dokumentation vorbereitet. Startdatum durch Betreiber bei Aktivierung festlegen, Ende nach sieben Kalendertagen (Europe/Berlin). Ohne bestätigtes Startdatum oder Budgetstatus keine autonome Implementierung.

## Queue (GitHub Issues sind Statusquelle)
| Tag frühestens | Codex | Claude |
|---|---|---|
| 1–2 | #191 SP02 Emulator CI | #192 SP03 Gesten |
| 3 | #193 SP04 Native (nach #191) | #194 SP05 State (nach #192) |
| 4 | #195 SP06 Performance (nach #191/#193) | #196 SP07 Motion (nach #192/#194) |
| 5 | #197 SP08 Editor (nach #193/#195) | #198 SP09 UI (nach #194/#196) |
| 6–7 | #199 SP10 Integration | Nur gezielte UI-Korrekturen zu #199, mit Codex koordinieren |

#52 und #55 wiederverwenden, nicht duplizieren; #53 TurboModule, neue Features, DeX und weitere Detectoren zurückstellen. Tagesangaben sind früheste Startpunkte, keine Pflicht zur Neueröffnung. Tag 1 dient auch der gemeinsamen Prüfung, ein kleiner erster Umsetzungsschritt ist nach Abgleich erlaubt.

## Dispatch pro Lauf
1. AGENTS.md und diese Datei auf dem aktuellen Sprint-Branch lesen; relevante Abschnitte von Architecture.md und Testplan.md konsultieren. Für UI Design-Regeln lesen, bei Architektur Entscheidungen.md. Kein erneutes Gesamtaudit.
2. Aktuelles Datum in Europe/Berlin, bestätigtes Start-/Enddatum, Budget und offene eigene PRs/Issues prüfen. Ohne beobachtbares Restkontingent oder aktuelle manuelle Budgetfreigabe nur kurzen Blocker melden, keine Implementierung. Budgetfreigabe gilt höchstens für einen Lauf.
3. Bestehenden eigenen PR zuerst abschließen (nur neue relevante Befunde); keine konkurrierende Session. Sonst frühestes eigenes offenes Issue mit erfüllten Abhängigkeiten wählen. Vor Arbeit Issue-Kommentar mit Rolle, Base-SHA, Scope und Status IN_PROGRESS hinterlegen. Bei aktivem Claim nicht doppelt beginnen. Bei Blocker kommentieren und beenden; nur bei ausreichendem Budget eine unabhängige freigegebene Aufgabe wählen. Keine Wiederholung unveränderter Blocker.
4. Isolierter Branch vom aktuellen Sprint-HEAD, Anbieter-Branchname zulässig. Keine direkten main-Pushes. PR gegen sprint/stability; wenn Anbieter nur main als Ziel zulässt, PR nicht mergen und Ziel durch Betreiber korrigieren lassen. Kein Force-Push. Nur Codex integriert nach Pflichtchecks und ggf. gezieltem Cross-Review; keine Umgehung von Branch-Regeln. Claude liefert PR und meldet Bereitstatus.
5. Tests gezielt lokal/cloud, dann CI; keine unendlichen Retries. Bei zwei gleichartigen Fehlschlägen stoppen und Ursache dokumentieren. Issue erst bei integrierter, nachgewiesener Erfüllung schließen. Nicht ausgeführte Tests kennzeichnen. Abhängigkeit gilt nur bei nachweislich integriertem Ergebnis, nicht bloß geschlossenem Issue.
6. Höchstens ein Arbeitspaket pro Lauf, kompakte Übergabe (Issue, Base-/Head-SHA, PR, Tests samt Links, Verträge, Blocker, nächste Aktion). Bei fehlendem Schreibzugriff keine Umgehung. Kein autonomer Start weiterer Agenten.

## Kontingent (je Anbieter getrennt)
60 Prozentpunkte regulär, 15 Fehlerpuffer, 25 Reserve. Kumulative reguläre Zielgrenzen Tag 1–7: 8/18/28/38/47/55/60 Prozentpunkte, bei bereits verbrauchter Nutzung entsprechend kürzen. Ab 40% Rest nur kritische Integration; bei 25% Rest stoppen. Kurze Nutzungsfenster ebenfalls beachten. Keine Zusatznutzung, API-Abrechnung, bezahlten Runner oder Guthabennachladung. Keine Garantie durch Prompt allein; Anbieterlimit ist kein Budget-API. Wenn der Agent keine verlässlichen Nutzungswerte sehen kann, benötigt er eine aktuelle Betreiberfreigabe vor jeder Implementierung. Nicht behaupten, Reserve automatisch durchsetzen zu können. Standardmodell mittlerer Aufwand, High nur bei komplexer Ursache; keine redundanten Subagenten/Logs.

## Release
Tag 6 Feature-Freeze. #199 bündelt Pflichtprüfungen auf integriertem SHA; optionale Aufgaben explizit verschieben, kritische nicht. Kein Main-Merge ohne nachgewiesene Pflichtchecks, Freigabe und unveränderte geprüfte Grundlage. Bestehender signierter Release-Workflow bleibt erhalten. Bei Hardware-Blockern Release-Kandidat statt unbelegtem stabilen Release. Nach sieben Tagen keine neue Arbeit, nur Abschlussbericht. Routines vom Betreiber beenden, falls kein automatisches Enddatum verfügbar.
