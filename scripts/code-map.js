/**
 * Writes docs/Code-Karte.md: every source file with the first sentence of its first doc comment,
 * grouped by folder. `node scripts/code-map.js --check` fails when the file is out of date (CI).
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'docs', 'Code-Karte.md');
const kotlinRoot = 'android/app/src/main/java/com/frieb/wasticker';

/** Files below `dir` (relative to root) whose name matches `re`, sorted. */
function walk(dir, re) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs, { withFileTypes: true })
    .flatMap((e) => {
      const rel = path.posix.join(dir, e.name);
      if (e.isDirectory()) return e.name === '__tests__' ? [] : walk(rel, re);
      return re.test(e.name) && !e.name.endsWith('.d.ts') ? [rel] : [];
    })
    .sort();
}

/** Cleans a doc comment body into its first sentence. */
function firstSentence(raw) {
  const text = raw
    .split('\n')
    .map((l) => l.replace(/^\s*\*\s?/, '').trim())
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  const sentence = /^(.+?[.!?])(\s|$)/.exec(text);
  const s = sentence ? sentence[1] : text;
  return s.length > 160 ? `${s.slice(0, 157)}…` : s;
}

/**
 * What a file is for: the doc comment on the declaration named like the file (component, hook,
 * object, class), else a doc comment at the very top of the file, before any code.
 */
function describe(file) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  const base = path.basename(file).replace(/\.(tsx?|kt)$/, '');
  // index.tsx is named after its folder (src/components/CreateTab/index.tsx → CreateTab).
  const name = base === 'index' ? path.basename(path.dirname(file)) : base;
  const main = new RegExp(
    String.raw`\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*(?:@\w+(?:\([^)]*\))?\s*)*` +
      String.raw`(?:export\s+)?(?:default\s+)?(?:(?:internal|data|abstract|open|sealed|enum|fun|async)\s+)*` +
      String.raw`(?:function|const|class|object|interface|type)\s+` + name + String.raw`\b`
  ).exec(text);
  if (main) return firstSentence(main[1]);
  // Otherwise the first comment before any declaration (after package and imports).
  const rest = text.replace(/^(?:\s*(?:package|import)\b[^\n]*\n|\s*\n)*/, '');
  const block = /^\s*\/\*\*([\s\S]*?)\*\//.exec(rest);
  if (block) return firstSentence(block[1]);
  const lines = /^(?:[ \t]*\/\/[^\n]*\n)+/.exec(rest);
  return lines ? firstSentence(lines[0].replace(/^[ \t]*\/\/ ?/gm, '')) : '';
}

function section(title, files, base) {
  const byDir = new Map();
  for (const f of files) {
    const dir = path.posix.dirname(path.posix.relative(base, f)) || '.';
    if (!byDir.has(dir)) byDir.set(dir, []);
    byDir.get(dir).push(f);
  }
  const lines = [`## ${title}`, ''];
  for (const [dir, list] of byDir) {
    lines.push(`### \`${dir === '.' ? base : path.posix.join(base, dir)}/\``, '');
    for (const f of list) {
      const d = describe(f);
      lines.push(`- \`${path.posix.basename(f)}\`${d ? ` – ${d}` : ''}`);
    }
    lines.push('');
  }
  return lines;
}

function render() {
  const ts = ['App.tsx', ...walk('src', /\.(ts|tsx)$/)];
  const kt = walk(kotlinRoot, /\.kt$/);
  return [
    '# Code-Karte',
    '',
    '<!-- Automatisch erzeugt von scripts/code-map.js (npm run codemap). Nicht von Hand ändern. -->',
    '',
    'Jede Quelldatei mit dem ersten Satz ihres Doku-Kommentars. Neue Dateien beginnen deshalb mit',
    'einem kurzen `/** … */`, das sagt, wofür sie da sind.',
    '',
    ...section('App (TypeScript)', ts.filter((f) => f !== 'App.tsx'), 'src'),
    ...section('Android (Kotlin)', kt, kotlinRoot),
  ].join('\n');
}

const next = render();
if (process.argv.includes('--check')) {
  const current = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  if (current !== next) {
    console.error('docs/Code-Karte.md ist veraltet. Bitte `npm run codemap` ausführen und committen.');
    process.exit(1);
  }
} else {
  fs.writeFileSync(out, next);
}
