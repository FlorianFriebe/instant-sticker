// Claude Code Stop hook: run the TypeScript check before Claude finishes a turn,
// but only when TypeScript files changed. Exit code 2 sends the errors back to Claude.
const { spawnSync } = require('node:child_process');

let input = '';
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  try {
    // Avoid loops: if this hook already blocked once, let Claude stop.
    if (JSON.parse(input).stop_hook_active) process.exit(0);
  } catch {
    // No payload: run the check anyway.
  }
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const opts = { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' };

  const changed = spawnSync('git', ['status', '--porcelain'], opts).stdout || '';
  if (!/\.(ts|tsx)\s*$/m.test(changed)) process.exit(0);

  const res = spawnSync('npx', ['tsc', '--noEmit'], opts);
  if (res.status === 0) process.exit(0);
  process.stderr.write(`Typecheck schlägt fehl:\n${res.stdout}${res.stderr}`);
  process.exit(2);
});
