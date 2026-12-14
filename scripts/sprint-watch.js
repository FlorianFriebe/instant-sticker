#!/usr/bin/env node
/**
 * Local event-driven PC watcher for running Claude Code CLI and Codex CLI on sprint/stability
 * with zero idle tokens, isolated git worktrees, automatic rate-limit cooldown, and night window.
 *
 * Usage:
 *   node scripts/sprint-watch.js                         # Poll every 5 min, both agents, max 2 tasks/24h each
 *   node scripts/sprint-watch.js --night 23-08           # Only start new tasks between 23:00 and 08:00
 *   node scripts/sprint-watch.js --once                  # Run at most 1 ready task per agent, then exit
 *   node scripts/sprint-watch.js --agent claude          # Only run one agent
 *   node scripts/sprint-watch.js --max-per-day 2         # Limit completed runs per agent per 24h
 *   node scripts/sprint-watch.js --interval 300          # Poll interval in seconds (default 300)
 *   node scripts/sprint-watch.js --dry-run               # Print what would run without launching CLIs
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const {
  SPRINT_BRANCH,
  LABELS,
  SPRINT_ISSUES,
  isRateLimitOutput,
  inHourWindow,
} = require('./sprint-graph');
const { nextForAgent } = require('./sprint-next');

const REPO_ROOT = path.resolve(__dirname, '..');
const LOG_DIR = path.join(REPO_ROOT, '.sprint-logs');
const COOLDOWN_MS = 65 * 60 * 1000; // Wait 65 min after hitting a 5h/rate limit.
const RUN_TIMEOUT_MS = 120 * 60 * 1000; // Hard safety cap per agent run (120 min).

function parseArgs(argv) {
  const opts = {
    agents: ['claude', 'codex'],
    night: null,
    once: false,
    dryRun: false,
    intervalSec: 300,
    maxPerDay: 10,
    claudeModel: process.env.CLAUDE_MODEL || 'sonnet',
    codexModel: process.env.CODEX_MODEL || '',
    claudeMaxTurns: Number(process.env.CLAUDE_MAX_TURNS || 80),
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--once') opts.once = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--night' && argv[i + 1]) opts.night = argv[++i];
    else if (a === '--agent' && argv[i + 1]) opts.agents = [argv[++i].toLowerCase()];
    else if (a === '--interval' && argv[i + 1]) opts.intervalSec = Math.max(30, Number(argv[++i]) || 300);
    else if (a === '--max-per-day' && argv[i + 1]) opts.maxPerDay = Math.max(1, Number(argv[++i]) || 2);
  }
  return opts;
}

function log(msg) {
  const ts = new Date().toLocaleTimeString('de-DE', { hour12: false });
  console.log(`[${ts}] ${msg}`);
}

function git(args, cwd = REPO_ROOT) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function gh(args, cwd = REPO_ROOT) {
  return execFileSync('gh', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function worktreePath(agent) {
  return path.resolve(REPO_ROOT, '..', `${path.basename(REPO_ROOT)}-wt-${agent}`);
}

function ensureWorktree(agent, targetRef) {
  const wt = worktreePath(agent);
  git(['fetch', 'origin', SPRINT_BRANCH]);
  if (!fs.existsSync(wt)) {
    log(`${agent}: lege isoliertes Worktree an (${wt})`);
    git(['worktree', 'add', '--detach', wt, targetRef]);
  } else {
    git(['fetch', 'origin'], wt);
    git(['reset', '--hard'], wt);
    git(['clean', '-fd'], wt);
    git(['checkout', '--detach', targetRef], wt);
  }
  if (!fs.existsSync(path.join(wt, 'node_modules'))) {
    log(`${agent}: installiere npm-Abhängigkeiten einmalig im Worktree (npm ci)...`);
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    execFileSync(npmCmd, ['ci'], { cwd: wt, stdio: 'inherit', shell: process.platform === 'win32' });
  }
  return wt;
}

function buildPrompt(task) {
  if (task.action === 'FIX_PR') {
    return [
      `Repariere deinen PR #${task.pr} (Branch "${task.branch}") gegen "${task.sprintBranch}".`,
      `Regeln (sparsam mit Tokens!):`,
      `1. Prüfe zuerst nur die Ursache: gh pr view ${task.pr} --comments, gh pr checks ${task.pr} und ggf. gh run view <run-id> --log-failed | tail -120.`,
      `2. Falls Merge-Konflikt mit ${task.sprintBranch}: git fetch origin ${task.sprintBranch} && git merge origin/${task.sprintBranch}, sauber lösen.`,
      `3. Lies nur betroffene Dateien (NICHT docs/Code-Karte.md komplett lesen).`,
      `4. Führe die betroffenen Checks lokal aus, committe und pushe auf "${task.branch}".`,
      `5. Maximal 2 Fehlversuche: wenn es danach noch klemmt, kommentiere kurz die Ursache auf PR #${task.pr} und beende dich.`,
    ].join('\n');
  }
  const focus = (task.focusFiles || []).map((f) => `- ${f}`).join('\n');
  return [
    `Bearbeite genau Issue #${task.number} (${task.code}: ${task.title}) gegen Branch "${task.sprintBranch}".`,
    ``,
    `Issue-Beschreibung:`,
    task.body,
    ``,
    `Start-Dateien (lies zuerst NUR diese + relevante Abschnitte aus AGENTS.md / docs/SPRINT.md, NICHT docs/Code-Karte.md komplett):`,
    focus,
    ``,
    `Arbeitsablauf:`,
    `1. Erstelle Branch "${task.suggestedBranch}" vom aktuellen HEAD (${task.sprintBranch}).`,
    `2. Setze den Umfang sauber und minimal um. Halte Design-Regeln und Architekturverträge ein.`,
    `3. Führe gezielte Tests + Checks aus (npx tsc --noEmit, npx expo lint, npm run deadcode, npm run codemap falls Dateien neu/verschoben, relevante Tests).`,
    `4. Pushe "${task.suggestedBranch}" und öffne genau EINEN PR gegen "${task.sprintBranch}" mit "Closes #${task.number}" im PR-Text.`,
    `5. Nicht selbst mergen – GitHub Auto-Merge übernimmt nach grüner CI.`,
    `6. Bei 2 gleichartigen Fehlern: Blocker auf #${task.number} kommentieren, Label setzen (gh issue edit ${task.number} --add-label ${LABELS.blocked} --remove-label ${LABELS.inProgress}) und beenden.`,
  ].join('\n');
}

function runCli(agent, cwd, prompt, opts) {
  return new Promise((resolve) => {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const logFile = path.join(LOG_DIR, `${stamp}-${agent}.log`);
    const outStream = fs.createWriteStream(logFile);

    const isWin = process.platform === 'win32';
    const cmd = agent === 'claude' ? (isWin ? 'claude.cmd' : 'claude') : isWin ? 'codex.cmd' : 'codex';
    const args =
      agent === 'claude'
        ? [
            '-p',
            '--model',
            opts.claudeModel,
            '--max-turns',
            String(opts.claudeMaxTurns),
            '--allowedTools',
            'Bash,Read,Edit,Write,Grep,Glob',
          ]
        : [
            'exec',
            '-s',
            'danger-full-access',
            '--trust',
            ...(opts.codexModel ? ['-m', opts.codexModel] : []),
            '-',
          ];

    log(`${agent}: starte CLI (Log: ${path.relative(REPO_ROOT, logFile)})`);
    const startedAt = Date.now();
    const child = spawn(cmd, args, { cwd, shell: isWin, env: process.env, stdio: ['pipe', 'pipe', 'pipe'] });
    // Pass prompt via stdin so multi-line text never breaks Windows cmd.exe quoting or length limits.
    child.stdin.end(prompt);

    let combined = '';
    const onData = (chunk) => {
      const s = chunk.toString();
      outStream.write(s);
      combined += s;
      if (combined.length > 20000) combined = combined.slice(-20000);
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);

    const timer = setTimeout(() => {
      log(`${agent}: Zeitlimit (${RUN_TIMEOUT_MS / 60000} Min) erreicht – beende Prozess.`);
      if (isWin && child.pid) {
        try {
          execFileSync('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' });
          return;
        } catch {
          // Fall through to child.kill.
        }
      }
      child.kill('SIGTERM');
    }, RUN_TIMEOUT_MS);

    child.on('close', (code) => {
      clearTimeout(timer);
      outStream.end();
      resolve({ code: code ?? 1, output: combined, logFile, durationMs: Date.now() - startedAt });
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      outStream.write(`\nSPAWN ERROR: ${err.message}\n`);
      outStream.end();
      resolve({ code: 1, output: err.message, logFile, durationMs: Date.now() - startedAt });
    });
  });
}

function allSprintIssuesClosed() {
  const raw = JSON.parse(gh(['issue', 'list', '--state', 'open', '--limit', '60', '--json', 'number']) || '[]');
  const openSet = new Set(raw.map((i) => i.number));
  return SPRINT_ISSUES.every((s) => !openSet.has(s.number));
}

function clearInProgress(issueNumber) {
  try {
    gh(['issue', 'edit', String(issueNumber), '--remove-label', LABELS.inProgress]);
  } catch {
    // Ignore cleanup errors.
  }
}

async function runAgentTurn(agent, state, opts) {
  if (state.running[agent]) return;
  if (Date.now() < (state.cooldownUntil[agent] || 0)) {
    const mins = Math.ceil((state.cooldownUntil[agent] - Date.now()) / 60000);
    log(`${agent}: im Cooldown wegen Abo-Limit (noch ~${mins} Min).`);
    return;
  }
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  state.runs[agent] = (state.runs[agent] || []).filter((t) => t > dayAgo);
  if (state.runs[agent].length >= opts.maxPerDay) {
    log(`${agent}: Tageslimit (${opts.maxPerDay} Läufe/24h) erreicht – schone Kontingent.`);
    return;
  }

  let task;
  try {
    task = nextForAgent(agent);
  } catch (err) {
    log(`${agent}: GitHub-Abfrage fehlgeschlagen: ${err.message}`);
    return;
  }
  if (task.action === 'NO_WORK') {
    log(`${agent}: keine Arbeit (${task.reason})`);
    return;
  }
  if (opts.dryRun) {
    log(`${agent}: [DRY-RUN] würde ausführen: ${task.action} ${task.number ? '#' + task.number : 'PR #' + task.pr}`);
    return;
  }

  state.running[agent] = true;
  try {
    const targetRef = task.action === 'FIX_PR' ? `origin/${task.branch}` : `origin/${SPRINT_BRANCH}`;
    if (task.action === 'FIX_PR') git(['fetch', 'origin', task.branch]);
    const wt = ensureWorktree(agent, targetRef);
    if (task.action === 'FIX_PR') git(['checkout', '-B', task.branch, `origin/${task.branch}`], wt);
    else gh(['issue', 'edit', String(task.number), '--add-label', LABELS.inProgress]);

    const res = await runCli(agent, wt, buildPrompt(task), opts);
    if (isRateLimitOutput(res.output)) {
      log(`${agent}: Abo-/5h-Limit erkannt – 65 Min Pause. Issue bleibt ready.`);
      state.cooldownUntil[agent] = Date.now() + COOLDOWN_MS;
      if (task.action === 'WORK_ISSUE') clearInProgress(task.number);
      return;
    }

    if (res.code === 0 || res.durationMs >= 5000) {
      state.runs[agent].push(Date.now());
    }
    if (res.code !== 0) {
      log(`${agent}: beendet mit Exit-Code ${res.code} (siehe ${res.logFile}).`);
      if (task.action === 'WORK_ISSUE') clearInProgress(task.number);
    } else {
      log(`${agent}: Lauf sauber abgeschlossen.`);
    }
  } finally {
    state.running[agent] = false;
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const state = { running: {}, cooldownUntil: {}, runs: {} };
  log(
    `Sprint-Watcher gestartet (Agenten: ${opts.agents.join(', ')}, Intervall: ${opts.intervalSec}s, max/24h: ${opts.maxPerDay}${opts.night ? `, Nachtfenster: ${opts.night}` : ''})`
  );

  while (true) {
    try {
      if (allSprintIssuesClosed()) {
        log('Alle Sprint-Issues (#191-#199) sind geschlossen! Beende Watcher.');
        break;
      }
    } catch (err) {
      log(`Statusprüfung fehlgeschlagen: ${err.message}`);
    }

    const hour = new Date().getHours();
    if (opts.night && !inHourWindow(hour, opts.night)) {
      log(`Außerhalb des Nachtfensters (${opts.night}) – warte (0 Tokens).`);
    } else {
      await Promise.all(opts.agents.map((agent) => runAgentTurn(agent, state, opts)));
    }

    if (opts.once) break;
    await new Promise((r) => setTimeout(r, opts.intervalSec * 1000));
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
