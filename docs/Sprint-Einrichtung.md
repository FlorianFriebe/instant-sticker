# Stability Sprint – Einrichtung auf dem PC (Schritt für Schritt)

Mit dieser Einrichtung arbeiten **Claude (Claude Pro)** und **Codex (ChatGPT Plus)** die Issues `#191`–`#199` weitgehend selbstständig auf dem Branch `sprint/stability` ab – mit **0 € Zusatzkosten**, **0 Leerlauf-Tokens** und automatischem Merge nach grüner CI.

Erst ganz am Ende, nach `#199` (SP10), entsteht ein einzelner Draft-PR `sprint/stability → main`, den du selbst prüfst und mergst.

---

## 1. Alte Zeitpläne in Claude & Codex ausschalten

**Ja – bitte alle bisherigen Zeitpläne / Routines in Claude und Codex löschen oder pausieren.**
Grund:
- Die alten Zeitpläne liefen nach festen Uhrzeiten (auch ohne Arbeit) und blockierten sich wegen der alten manuellen Budget-Freigabe selbst.
- Wenn alte Zeitpläne parallel zum PC-Watcher laufen, verbrauchen sie doppelt Abo-Kontingent und können sich gegenseitig ins Gehege kommen.

Ab jetzt steuert **ausschließlich** `scripts/sprint-watch.js` auf deinem PC, wann Claude und Codex starten.

---

## 2. Einmalige Voraussetzungen auf dem PC

Prüfe in PowerShell / Terminal, ob diese Werkzeuge installiert und eingeloggt sind:

```bash
git --version
node -v          # empfohlen: Node 20 oder 22+
gh --version
claude --version
codex --version
```

Falls noch etwas fehlt:

- **GitHub CLI (`gh`):** Einmalig anmelden:
  ```bash
  gh auth login
  ```
  (GitHub.com → HTTPS → Login with a web browser)
- **Claude Code CLI (`claude`):** Falls noch nicht installiert: `npm install -g @anthropic-ai/claude-code`, danach einmal `claude` starten und mit deinem **Claude-Pro-Konto** einloggen (kein API-Key nötig).
- **Codex CLI (`codex`):** Falls noch nicht installiert: `npm install -g @openai/codex`, danach einmal `codex login` ausführen und mit deinem **ChatGPT-Plus-Konto** einloggen (kein API-Key nötig).
- **Windows-Energieeinstellungen (für Nachtbetrieb):**
  *Einstellungen → System → Strom und Akku → Bildschirm und Energiesparmodus*: bei **Netzbetrieb** den Energiesparmodus auf **Nie** stellen (Monitor darf natürlich ausgehen).

---

## 3. Repository auf `sprint/stability` bringen

Im Projektordner auf deinem PC:

```bash
git fetch origin
git checkout sprint/stability
git pull
npm ci
```

---

## 4. Trockentest (verbraucht 0 Tokens)

Prüfe den aktuellen Stand aller 9 Sprint-Issues:

```bash
node scripts/sprint-next.js --status
```

Du solltest `#191` bis `#199` sehen – noch **keines** davon ist als `BEREIT` markiert, weil der Sprint noch nicht gestartet wurde.

Teste auch den Watcher im Trockenmodus:

```bash
node scripts/sprint-watch.js --once --dry-run
```

Beide Agenten melden `keine Arbeit` – das zeigt, dass `gh` und die Skripte funktionieren, ohne einen einzigen Token zu verbrauchen.

---

## 5. Sprint scharf schalten (genau einmal ausführen)

Sobald du bereit bist loszulegen:

```bash
node scripts/sprint-next.js --start
```

Das setzt automatisch:
- `sprint:ready-codex` auf `#191` (SP02 Emulator CI)
- `sprint:ready-claude` auf `#192` (SP03 Gesten)

Danach noch einmal prüfen:

```bash
node scripts/sprint-next.js --status
```

Jetzt stehen `#191` und `#192` auf `BEREIT`. Alle späteren Issues (`#193`–`#199`) werden automatisch von GitHub Actions freigeschaltet, sobald ihre Vorgänger grün gemergt wurden.

---

## 6. Watcher starten (z. B. über Nacht)

**Empfohlen für Nachtbetrieb (23:00–08:00 Uhr, max. 2 Läufe/24h je Agent):**

```bash
node scripts/sprint-watch.js --night 23-08
```

**Alternative – sofort rund um die Uhr laufen lassen (max. 2 Läufe/24h je Agent):**

```bash
node scripts/sprint-watch.js
```

**Alternative – erst einmal nur genau 1 Durchlauf zum Ausprobieren:**

```bash
node scripts/sprint-watch.js --once
```

Was der Watcher automatisch für dich erledigt:
- Prüft alle 5 Minuten kostenlos per `gh`, ob für Claude oder Codex eine Aufgabe bereitsteht (`WORK_ISSUE`) oder ein PR repariert werden muss (`FIX_PR`).
- Legt zwei komplett getrennte Arbeitsordner neben dem Repo an (`../instant-sticker-wt-claude` und `../instant-sticker-wt-codex`), damit sich Claude und Codex beim Bearbeiten nie in die Quere kommen (und führt darin beim ersten Mal automatisch `npm ci` aus).
- Stoppt einen Agenten automatisch für 65 Minuten, falls das 5-Stunden-Abo-Limit erreicht wird, ohne das Issue zu verlieren.
- Schreibt jedes Protokoll in `.sprint-logs/` (von Git ignoriert).
- Beendet sich automatisch, sobald alle Issues `#191`–`#199` geschlossen sind.

> **Wichtiger Hinweis zu GitHub Auto-Merge:**
> Damit GitHub Actions auf abgeschlossene `PR Checks` reagieren kann (`workflow_run`), muss die Datei `.github/workflows/sprint-orchestrator.yml` auf dem Standard-Branch `main` liegen. (Nur diese eine Workflow-Datei auf `main` löst **kein** APK-Release aus.)

---

## 7. Morgens in 10 Sekunden prüfen & am Ende releasen

- **Fortschritt ansehen:**
  ```bash
  node scripts/sprint-next.js --status
  ```
- **Falls ein Issue auf `BLOCKIERT` steht:** Kurz den letzten Kommentar im GitHub-Issue lesen (oder die letzte Datei in `.sprint-logs/`). Nach Klärung einfach `sprint:blocked` entfernen – der Watcher macht automatisch weiter.
- **Am Ende des Sprints:** Nach `#199` öffnet GitHub Actions automatisch einen **Draft-PR `sprint/stability → main`**. Diesen prüfst du in Ruhe und mergst ihn erst, wenn du das neue Release auslösen willst.
- **Watcher stoppen:** Im Terminal einfach `Strg + C` drücken.
