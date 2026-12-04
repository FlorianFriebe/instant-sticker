// Claude Code PostToolUse hook: lint a file right after Claude edits it.
// Reads the hook payload from stdin; exit code 2 feeds the lint output back to Claude.
const { spawnSync } = require('node:child_process');
const path = require('node:path');

let input = '';
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  let file;
  try {
    file = JSON.parse(input).tool_input?.file_path;
  } catch {
    process.exit(0);
  }
  if (!file || !/\.(ts|tsx|js)$/.test(file) || file.includes('node_modules')) process.exit(0);

  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const rel = path.relative(root, file);
  if (rel.startsWith('..') || rel.startsWith('android')) process.exit(0);

  const res = spawnSync('npx', ['eslint', '--max-warnings=0', rel], {
    cwd: root,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  if (res.status === 0) process.exit(0);
  process.stderr.write(`ESLint meldet Probleme in ${rel}:\n${res.stdout}${res.stderr}`);
  process.exit(2);
});
