// Claude Code SessionStart hook: install npm dependencies in fresh cloud sessions,
// so typecheck, lint and tests work right away. Local sessions are left alone.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
if (process.env.CLAUDE_CODE_REMOTE !== 'true') process.exit(0);
if (fs.existsSync(path.join(root, 'node_modules', '.package-lock.json'))) process.exit(0);

const res = spawnSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: root, stdio: 'inherit' });
// Never block the session: a failed install only means the checks need a manual `npm ci`.
if (res.status !== 0) console.log("npm ci fehlgeschlagen, bitte von Hand ausführen.");
