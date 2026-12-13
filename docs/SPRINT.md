# Stability Sprint – gemeinsame Steuerung

Ausgangscommit: `47ad259d062d01c1c5e3e9adbdc93b69bf17a3e6`. Integration ausschließlich auf `sprint/stability`. SP01 (Bootstrap) ist abgeschlossen.

Die Steuerung läuft **ereignisgesteuert über GitHub-Labels + GitHub Actions** (`scripts/sprint-next.js`, `scripts/sprint-watch.js`, `.github/workflows/sprint-orchestrator.yml`) – ohne starre Tages-Sperren, ohne manuelle Einzel-Budgetfreigabe und ohne Cross-Review-Flaschenhals. Nur der finale Merge `sprint/stability → main` erfordert die Freigabe durch den Betreiber.

## Queue (GitHub Issues sind einzige Statusquelle)

| Welle | Codex (Native / CI / Build) | Claude (UI / Gesten / Motion / State) |
|---|---|---|
| 1 | `#191` SP02 Emulator CI & `#193` SP04 Native (unabhängig) | `#192` SP03 Gesten |
| 2 | `#195` SP06 Performance (nach `#193`) | `#194` SP05 State (nach `#192`) |
| 3 | `#197` SP08 Editor (nach `#193`, `#195`) | `#196` SP07 Motion (nach `#192`, `#194`) |
| 4 | — | `#198` SP09 UI (nach `#194`, `#196`) |
| 5 | `#199` SP10 Integration (nach `#191`–`#198`) | Nur gezielte UI-Korrekturen zu `#199` falls nötig |

TurboModule-Umbau, neue Features, DeX und weitere Detectoren bleiben außerhalb dieses Sprints. `#193 → #195 → #197` sind bewusst von `#191` (Emulator CI) entkoppelt, damit Codex bei Emulator-Problemen nicht blockiert wird.

## Label-Zustandsmaschine (0 KI-Tokens)

- `sprint:ready-codex` / `sprint:ready-claude`: Aufgabe ist frei und alle Vorgänger sind auf `sprint/stability` integriert.
- `sprint:in-progress`: Ein Agent bearbeitet das Issue gerade (Verhinderung von Doppelarbeit).
- `sprint:fix-needed` (auf einem PR): `PR Checks` fehlgeschlagen oder Merge-Konflikt → der nächste Lauf dieses Agenten repariert **zuerst** diesen PR, bevor ein neues Issue angefasst wird.
- `sprint:blocked`: Zwei gleichartige Fehlschläge oder echter externer Blocker → Agent kommentiert Ursache und stoppt.
- `sprint:done`: PR wurde grün in `sprint/stability` gemergt, Issue automatisch geschlossen.

## Ablauf pro Lauf (Token-Diät)

1. **Dispatch ohne Tokens:** `node scripts/sprint-next.js <claude|codex>` liefert genau **eine** Aufgabe (`FIX_PR`, `WORK_ISSUE` oder `NO_WORK`). Bei `NO_WORK` sofort beenden (0 Tokens über `sprint-watch.js`).
2. **Sparsames Lesen:** Nur `AGENTS.md` (Kurzregeln), diese Datei, die im Issue bzw. in `focusFiles` genannten Dateien und gezielt betroffene Abschnitte aus `docs/Architecture.md`, `docs/Testplan.md` oder `docs/Design-Regeln.md` lesen. **Nie** die komplette `docs/Code-Karte.md` (60 KB) laden und kein erneutes Gesamtaudit durchführen.
3. **Isolierter Branch & PR:** Branch vom aktuellen `sprint/stability`-HEAD erstellen (z. B. `claude/sp03-192` oder `codex/sp02-191`). Keine direkten `main`-Pushes, kein Force-Push. Genau **einen** PR gegen `sprint/stability` mit `Closes #<nr>` im Text öffnen.
4. **Gezielte Checks:** Nur betroffene Tests + Pflichtchecks (`npx tsc --noEmit`, `npx expo lint`, `npm run deadcode`, `npm run codemap` bei neuen/verschobenen Dateien) ausführen. Bei fehlgeschlagenem CI nur `--log-failed | tail -120` lesen.
5. **Auto-Merge statt Cross-Review:** Sobald `PR Checks` auf dem PR grün sind, mergt `.github/workflows/sprint-orchestrator.yml` automatisch per Squash in `sprint/stability`, schließt das Issue und schaltet abhängige Nachfolge-Issues per Label frei. Agenten mergen nicht selbst und reviewen sich nicht gegenseitig.
6. **Abbruchregel:** Höchstens **ein** Arbeitspaket pro Lauf. Nach **zwei gleichartigen Fehlschlägen** stoppen, Ursache im Issue/PR kommentieren, `sprint:blocked` setzen und beenden. Keine unendlichen Retries, keine neuen bezahlten Services, kein autonomes Starten weiterer Agenten.

## Kontingent-Schutz (Claude Pro & ChatGPT Plus)

- Keine kostenpflichtigen API-Keys, kein Extra-Guthaben, keine bezahlten GitHub-Runner (`instant-sticker` ist ein öffentliches Repo → kostenlose `ubuntu-latest`-Runner).
- **Lokal über `scripts/sprint-watch.js`:**
  - Standardmäßig höchstens **2 abgeschlossene Läufe pro 24 Stunden** je Agent (`--max-per-day 2`), optional auf ein Nachtfenster begrenzt (`--night 23-08`).
  - Claude läuft standardmäßig auf `sonnet` mit `--max-turns 45`; Codex auf dem Standardmodell (`codex exec -s danger-full-access --trust`).
  - Bei erkanntem 5h-/Nutzungslimit pausiert der Watcher den betroffenen Agenten automatisch **65 Minuten** und lässt das Issue auf `ready` stehen (ohne Tages-Slot zu verbrauchen).

## Release (`sprint/stability → main`)

- Sobald `#199` (SP10) geschlossen und auf `sprint/stability` integriert ist, öffnet der Orchestrator automatisch genau **einen** Draft-PR `sprint/stability → main` (*Stability Sprint: Release Candidate*).
- Erst nach persönlicher Prüfung und Merge dieses PRs durch den Betreiber baut `release-apk.yml` das signierte Release. Bei offenen Hardware-Punkten bleibt es ein Release-Kandidat.
- Einrichtung auf dem PC Schritt für Schritt: siehe [`docs/Sprint-Einrichtung.md`](Sprint-Einrichtung.md).
