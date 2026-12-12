#!/usr/bin/env node
/**
 * Zero-token sprint dispatcher for Claude and Codex.
 * Usage:
 *   node scripts/sprint-next.js claude     # JSON next action for Claude (FIX_PR / WORK_ISSUE / NO_WORK)
 *   node scripts/sprint-next.js codex      # JSON next action for Codex
 *   node scripts/sprint-next.js --status   # Human-readable table of #191-#199
 *   node scripts/sprint-next.js --start    # Mark #191 (Codex) and #192 (Claude) as ready
 */
'use strict';

const { execFileSync } = require('child_process');
const {
  SPRINT_BRANCH,
  LABELS,
  SPRINT_ISSUES,
  readyLabelFor,
  extractSprintIssues,
} = require('./sprint-graph');

function ghJson(args) {
  const out = execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(out || '[]');
}

function ghRun(args) {
  execFileSync('gh', args, { encoding: 'utf8', stdio: 'inherit' });
}

function ownerOfPr(pr) {
  const head = (pr.headRefName || '').toLowerCase();
  if (head.startsWith('claude/') || head.includes('claude')) return 'claude';
  if (head.startsWith('codex/') || head.includes('codex')) return 'codex';
  const refs = extractSprintIssues(`${pr.title}\n${pr.body}\n${pr.headRefName}`);
  for (const num of refs) {
    const spec = SPRINT_ISSUES.find((i) => i.number === num);
    if (spec) return spec.owner;
  }
  return null;
}

function labelNames(item) {
  return (item.labels || []).map((l) => (typeof l === 'string' ? l : l.name));
}

function loadSprintIssues() {
  const raw = ghJson([
    'issue',
    'list',
    '--state',
    'all',
    '--limit',
    '60',
    '--json',
    'number,title,body,state,labels',
  ]);
  const map = new Map();
  for (const issue of raw) {
    if (SPRINT_ISSUES.some((s) => s.number === issue.number)) {
      map.set(issue.number, {
        number: issue.number,
        title: issue.title,
        body: issue.body || '',
        state: issue.state,
        labels: labelNames(issue),
      });
    }
  }
  return map;
}

function loadSprintPrs() {
  return ghJson([
    'pr',
    'list',
    '--base',
    SPRINT_BRANCH,
    '--state',
    'open',
    '--limit',
    '20',
    '--json',
    'number,title,body,headRefName,labels,url',
  ]);
}

function nextForAgent(agent) {
  const prs = loadSprintPrs().filter((pr) => ownerOfPr(pr) === agent);

  // 1. Always repair own failing PR before opening new work.
  const broken = prs.find((pr) => labelNames(pr).includes(LABELS.fixNeeded));
  if (broken) {
    const refs = extractSprintIssues(`${broken.title}\n${broken.body}\n${broken.headRefName}`);
    return {
      action: 'FIX_PR',
      agent,
      sprintBranch: SPRINT_BRANCH,
      pr: broken.number,
      branch: broken.headRefName,
      title: broken.title,
      url: broken.url,
      issue: refs[0] || null,
    };
  }

  // 2. If own PR is already open and waiting for CI/auto-merge, do not start competing work.
  if (prs.length > 0) {
    return {
      action: 'NO_WORK',
      agent,
      reason: `Eigener PR #${prs[0].number} (${prs[0].headRefName}) wartet auf CI/Auto-Merge.`,
    };
  }

  // 3. Pick earliest open issue with sprint:ready-<agent> (not in-progress or blocked).
  const issueMap = loadSprintIssues();
  const readyLabel = readyLabelFor(agent);
  for (const spec of SPRINT_ISSUES) {
    if (spec.owner !== agent) continue;
    const issue = issueMap.get(spec.number);
    if (!issue || issue.state !== 'OPEN') continue;
    const labels = new Set(issue.labels);
    if (!labels.has(readyLabel) || labels.has(LABELS.inProgress) || labels.has(LABELS.blocked)) {
      continue;
    }
    const depsDone = spec.deps.every((d) => issueMap.get(d)?.state === 'CLOSED');
    if (!depsDone) continue;
    return {
      action: 'WORK_ISSUE',
      agent,
      sprintBranch: SPRINT_BRANCH,
      number: spec.number,
      code: spec.code,
      title: issue.title,
      body: issue.body,
      focusFiles: spec.focusFiles,
      suggestedBranch: `${agent}/${spec.code.toLowerCase()}-${spec.number}`,
    };
  }

  return {
    action: 'NO_WORK',
    agent,
    reason: `Kein offenes Issue mit Label "${readyLabel}".`,
  };
}

function printStatus() {
  const issueMap = loadSprintIssues();
  const prs = loadSprintPrs();
  console.log(`Sprint-Branch: ${SPRINT_BRANCH}`);
  console.log('Issue  Code  Agent   Status');
  console.log('-----  ----  ------  -------------------------');
  for (const spec of SPRINT_ISSUES) {
    const issue = issueMap.get(spec.number);
    const labels = new Set(issue ? issue.labels : []);
    let status = spec.deps.length === 0 ? 'nicht gestartet (--start)' : 'wartet auf Vorgänger';
    if (!issue) status = 'nicht gefunden';
    else if (issue.state === 'CLOSED' || labels.has(LABELS.done)) status = 'ERLEDIGT (gemergt)';
    else if (labels.has(LABELS.blocked)) status = 'BLOCKIERT';
    else if (labels.has(LABELS.inProgress)) status = 'IN ARBEIT';
    else if (labels.has(readyLabelFor(spec.owner))) status = 'BEREIT';
    console.log(
      `#${String(spec.number).padEnd(5)} ${spec.code.padEnd(5)} ${spec.owner.padEnd(7)} ${status}`
    );
  }
  if (prs.length > 0) {
    console.log('\nOffene Sprint-PRs:');
    for (const pr of prs) {
      const fix = labelNames(pr).includes(LABELS.fixNeeded) ? ' [FIX NEEDED]' : '';
      console.log(`  #${pr.number} ${pr.headRefName}: ${pr.title}${fix}`);
    }
  }
}

function startSprint() {
  const issueMap = loadSprintIssues();
  const starters = SPRINT_ISSUES.filter((s) => s.deps.length === 0);
  for (const spec of starters) {
    const issue = issueMap.get(spec.number);
    if (!issue || issue.state !== 'OPEN') {
      console.log(`#${spec.number} (${spec.code}) ist bereits geschlossen – übersprungen.`);
      continue;
    }
    const label = readyLabelFor(spec.owner);
    ghRun(['issue', 'edit', String(spec.number), '--add-label', label]);
    console.log(`#${spec.number} (${spec.code}, ${spec.owner}) -> Label "${label}" gesetzt.`);
  }
}

function main() {
  const arg = (process.argv[2] || '').trim().toLowerCase();
  if (arg === '--status') {
    printStatus();
    return;
  }
  if (arg === '--start') {
    startSprint();
    return;
  }
  if (arg === 'claude' || arg === 'codex') {
    const result = nextForAgent(arg);
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.error('Verwendung: node scripts/sprint-next.js <claude|codex|--status|--start>');
  process.exit(1);
}

if (require.main === module) {
  main();
}

module.exports = { nextForAgent };
