/** Dependency graph and label helpers shared by sprint-next.js, sprint-watch.js, and GitHub Actions. */
'use strict';

const SPRINT_BRANCH = 'sprint/stability';

const LABELS = {
  readyClaude: 'sprint:ready-claude',
  readyCodex: 'sprint:ready-codex',
  inProgress: 'sprint:in-progress',
  fixNeeded: 'sprint:fix-needed',
  blocked: 'sprint:blocked',
  done: 'sprint:done',
};

/** Ordered Stability Sprint queue (#191-#199) with owners, dependencies, and tight starter file hints. */
const SPRINT_ISSUES = [
  {
    number: 191,
    code: 'SP02',
    owner: 'codex',
    deps: [],
    focusFiles: ['.github/workflows/pr-checks.yml', '.github/actions/', 'docs/Testplan.md'],
  },
  {
    number: 192,
    code: 'SP03',
    owner: 'claude',
    deps: [],
    focusFiles: [
      'src/components/PacksTab/PackListView.tsx',
      'src/components/PacksTab/usePackDragSelect.ts',
      'src/components/PacksTab/packSelection.ts',
      'src/__tests__/packSelection.test.ts',
    ],
  },
  {
    number: 193,
    code: 'SP04',
    owner: 'codex',
    deps: [191],
    focusFiles: [
      'android/app/src/main/java/com/frieb/wasticker/packs/',
      'android/app/src/main/java/com/frieb/wasticker/bridge/',
      'src/__tests__/bridgeContract.test.ts',
    ],
  },
  {
    number: 194,
    code: 'SP05',
    owner: 'claude',
    deps: [192],
    focusFiles: [
      'src/components/PacksTab/',
      'src/components/EditorScreen/wide/',
      'src/components/CreateTab/galleryLayout.ts',
    ],
  },
  {
    number: 195,
    code: 'SP06',
    owner: 'codex',
    deps: [191, 193],
    focusFiles: [
      'android/app/src/main/java/com/frieb/wasticker/render/',
      'android/app/src/main/java/com/frieb/wasticker/system/CacheJanitor.kt',
      'docs/Testplan.md',
    ],
  },
  {
    number: 196,
    code: 'SP07',
    owner: 'claude',
    deps: [192, 194],
    focusFiles: ['src/motion/', 'src/tokens/motion.ts', 'docs/Design-Regeln.md'],
  },
  {
    number: 197,
    code: 'SP08',
    owner: 'codex',
    deps: [193, 195],
    focusFiles: [
      'android/app/src/main/java/com/frieb/wasticker/render/',
      'android/app/src/test/java/com/frieb/wasticker/render/',
    ],
  },
  {
    number: 198,
    code: 'SP09',
    owner: 'claude',
    deps: [194, 196],
    focusFiles: [
      'src/components/ui/BottomSheet.tsx',
      'src/components/ui/SheetModal.tsx',
      'src/components/EditorScreen/text/',
    ],
  },
  {
    number: 199,
    code: 'SP10',
    owner: 'codex',
    deps: [191, 192, 193, 194, 195, 196, 197, 198],
    focusFiles: ['docs/Testplan.md', 'docs/SPRINT.md'],
  },
];

function readyLabelFor(agent) {
  return agent === 'claude' ? LABELS.readyClaude : LABELS.readyCodex;
}

/** Finds all sprint issue numbers referenced in a PR title/body/branch (e.g. #192 or SP03). */
function extractSprintIssues(text) {
  const found = new Set();
  const str = String(text || '');
  for (const item of SPRINT_ISSUES) {
    const numRe = new RegExp(`#${item.number}\\b`);
    const codeRe = new RegExp(`\\b${item.code}\\b`, 'i');
    if (numRe.test(str) || codeRe.test(str)) found.add(item.number);
  }
  return [...found];
}

/**
 * Given a map of issue number -> { state: 'OPEN'|'CLOSED', labels: string[] }, returns the
 * sprint issues that should receive their `sprint:ready-*` label right now.
 */
function issuesToUnlock(issueMap) {
  const out = [];
  for (const spec of SPRINT_ISSUES) {
    const info = issueMap.get(spec.number);
    if (!info || info.state !== 'OPEN') continue;
    const labels = new Set(info.labels || []);
    const readyLabel = readyLabelFor(spec.owner);
    if (labels.has(readyLabel) || labels.has(LABELS.inProgress) || labels.has(LABELS.blocked)) {
      continue;
    }
    const depsDone = spec.deps.every((depNum) => {
      const dep = issueMap.get(depNum);
      return dep && dep.state === 'CLOSED';
    });
    if (depsDone) out.push({ number: spec.number, owner: spec.owner, label: readyLabel });
  }
  return out;
}

/** True when CLI output indicates a subscription 5h/weekly rate or usage limit. */
function isRateLimitOutput(text) {
  return /(rate.?limit|usage.?limit|5[- ]?hour|quota|too many requests|429|try again (in|at|later)|hit your limit)/i.test(
    String(text || '')
  );
}

/** True when `hour` (0..23) falls inside a window like "23-08" or "00-07" (supports midnight wrap). */
function inHourWindow(hour, windowSpec) {
  if (!windowSpec) return true;
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(String(windowSpec).trim());
  if (!m) return true;
  const start = Number(m[1]) % 24;
  const end = Number(m[2]) % 24;
  if (start === end) return true;
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

module.exports = {
  SPRINT_BRANCH,
  LABELS,
  SPRINT_ISSUES,
  readyLabelFor,
  extractSprintIssues,
  issuesToUnlock,
  isRateLimitOutput,
  inHourWindow,
};
