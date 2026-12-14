# Agent-Sprint-Prompts (PC-Watcher & Cloud-Fallback)

Standardmäßig brauchst du diese Prompts **nicht** von Hand einzutippen:
Auf dem PC übergibt [`scripts/sprint-watch.js`](../scripts/sprint-watch.js) den passenden, kompakten Prompt automatisch an Claude Code CLI und Codex CLI – und startet sie überhaupt nur, wenn `node scripts/sprint-next.js` echte Arbeit findet (0 Leerlauf-Tokens).

Falls der PC einmal aus ist und du ausnahmsweise einen einzelnen Lauf manuell in der Claude- oder Codex-Web/App-Oberfläche anstoßen möchtest, nutze diese kurzen Fallback-Prompts auf Branch `sprint/stability`.

> **Wichtig:** Alte feste Cloud-Zeitpläne bitte **pausieren oder löschen**, sobald der PC-Watcher läuft – sonst verbrauchen Cloud-Zeitpläne und PC parallel dein Abo-Kontingent.

## Codex (Cloud-Fallback)

```text
Du bist Engineering Lead (Codex) auf Branch sprint/stability.
1. Führe zuerst `node scripts/sprint-next.js codex` aus. Wenn `"action": "NO_WORK"`, melde kurz den Grund und beende dich sofort.
2. Bei `FIX_PR`: Lies nur die fehlgeschlagenen CI-Logs (`gh pr checks <pr>` / `gh run view <id> --log-failed | tail -120`), behebe die Ursache, pushe auf den PR-Branch.
3. Bei `WORK_ISSUE`: Lies nur AGENTS.md, docs/SPRINT.md und die in `focusFiles` genannten Dateien (NICHT docs/Code-Karte.md komplett). Erstelle Branch vom sprint/stability-HEAD, setze genau dieses eine Issue minimal sauber um, führe gezielte Checks/Tests aus und öffne einen PR gegen `sprint/stability` mit `Closes #<nr>`.
4. Nicht selbst mergen (GitHub Auto-Merge übernimmt nach grüner CI). Kein Push auf `main`. Nach 2 gleichartigen Fehlern Blocker kommentieren, `sprint:blocked` setzen und stoppen.
```

## Claude (Cloud-Fallback)

```text
Du bist Experience Lead (Claude) auf Branch sprint/stability.
1. Führe zuerst `node scripts/sprint-next.js claude` aus. Wenn `"action": "NO_WORK"`, melde kurz den Grund und beende dich sofort.
2. Bei `FIX_PR`: Lies nur die fehlgeschlagenen CI-Logs (`gh pr checks <pr>` / `gh run view <id> --log-failed | tail -120`), behebe die Ursache, pushe auf den PR-Branch.
3. Bei `WORK_ISSUE`: Lies nur AGENTS.md, docs/SPRINT.md, relevante Abschnitte aus docs/Design-Regeln.md und die in `focusFiles` genannten Dateien (NICHT docs/Code-Karte.md komplett). Erstelle Branch vom sprint/stability-HEAD, setze genau dieses eine Issue minimal sauber um, führe gezielte Checks/Tests aus und öffne einen PR gegen `sprint/stability` mit `Closes #<nr>`.
4. Nicht selbst mergen (GitHub Auto-Merge übernimmt nach grüner CI). Kein Push auf `main`, keine neuen Abhängigkeiten. Nach 2 gleichartigen Fehlern Blocker kommentieren, `sprint:blocked` setzen und stoppen.
```
