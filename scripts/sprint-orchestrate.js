#!/usr/bin/env node
/**
 * GitHub Actions helper for sprint-orchestrator.yml (0 AI tokens):
 * - retarget: redirects accidental sprint PRs from main to sprint/stability and clears stale fix-needed.
 * - on-ci: merges green sprint PRs, closes linked issues, unlocks next ready issues, or marks failed PRs.
 * - sync: unlocks any open sprint issues whose dependencies are all closed.
 */
'use strict';

const { execFileSync } = require('child_process');
const {
  SPRINT_BRANCH,
  LABELS,
  SPRINT_ISSUES,
  readyLabelFor,
  extractSprintIssues,
  issuesToUnlock,
} = require('./sprint-graph');

function gh(args, allowFail = false) {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (err) {
    if (allowFail) return '';
    throw err;
  }
}

function ghJson(args) {
  const out = gh(args);
  return JSON.parse(out || '[]');
}

function loadIssueMap() {
  const raw = ghJson([
    'issue',
    'list',
    '--state',
    'all',
    '--limit',
    '60',
    '--json',
    'number,state,labels',
  ]);
  const map = new Map();
  for (const item of raw) {
    if (SPRINT_ISSUES.some((s) => s.number === item.number)) {
      map.set(item.number, {
        state: item.state,
        labels: (item.labels || []).map((l) => l.name),
      });
    }
  }
  return map;
}

function unlockReadyIssues() {
  const issueMap = loadIssueMap();
  const toUnlock = issuesToUnlock(issueMap);
  for (const u of toUnlock) {
    console.log(`Unlocking #${u.number} (${u.owner}) -> ${u.label}`);
    gh(['issue', 'edit', String(u.number), '--add-label', u.label]);
  }

  // Once #199 (SP10) is closed, prepare one single Draft Release-Candidate PR to main.
  const sp10 = issueMap.get(199);
  if (sp10 && sp10.state === 'CLOSED') {
    const existing = ghJson([
      'pr',
      'list',
      '--base',
      'main',
      '--head',
      SPRINT_BRANCH,
      '--state',
      'open',
      '--json',
      'number',
    ]);
    if (existing.length === 0) {
      console.log(`Creating Draft Release-Candidate PR: ${SPRINT_BRANCH} -> main`);
      gh([
        'pr',
        'create',
        '--draft',
        '--base',
        'main',
        '--head',
        SPRINT_BRANCH,
        '--title',
        'Stability Sprint: Release Candidate (SP02–SP10)',
        '--body',
        'Alle Stability-Sprint-Pakete (#191–#199) sind auf `sprint/stability` integriert.\n\nBitte final prüfen und nach Freigabe in `main` mergen, um das Release auszulösen.',
      ]);
    }
  }
}

function handlePrEvent() {
  const prNum = process.env.PR_NUMBER;
  const baseRef = process.env.PR_BASE_REF || '';
  const headRef = process.env.PR_HEAD_REF || '';
  const action = process.env.PR_ACTION || '';
  const title = process.env.PR_TITLE || '';
  const body = process.env.PR_BODY || '';
  if (!prNum) return;

  // Never let an agent PR for #191-#199 accidentally target main (except the final sprint/stability PR).
  if (baseRef === 'main' && headRef !== SPRINT_BRANCH) {
    const refs = extractSprintIssues(`${title}\n${body}\n${headRef}`);
    if (refs.length > 0) {
      console.log(`Retargeting sprint PR #${prNum} from main -> ${SPRINT_BRANCH}`);
      gh(['pr', 'edit', prNum, '--base', SPRINT_BRANCH]);
      gh([
        'pr',
        'comment',
        prNum,
        '--body',
        `Ziel-Branch automatisch von \`main\` auf \`${SPRINT_BRANCH}\` umgestellt (Sprint-Schutzregel).`,
      ]);
    }
    return;
  }

  if (baseRef === SPRINT_BRANCH && action === 'synchronize') {
    gh(['pr', 'edit', prNum, '--remove-label', LABELS.fixNeeded], true);
  }
}

function handleCiCompleted() {
  const headSha = process.env.WORKFLOW_HEAD_SHA || '';
  const conclusion = process.env.WORKFLOW_CONCLUSION || '';
  const runUrl = process.env.WORKFLOW_RUN_URL || '';
  if (!headSha) return;

  const prs = ghJson([
    'pr',
    'list',
    '--base',
    SPRINT_BRANCH,
    '--state',
    'open',
    '--limit',
    '20',
    '--json',
    'number,title,body,headRefName,headRefOid,isDraft,labels',
  ]);
  const matching = prs.filter((pr) => pr.headRefOid === headSha && !pr.isDraft);
  if (matching.length === 0) {
    console.log(`No open non-draft PR against ${SPRINT_BRANCH} for SHA ${headSha}.`);
    return;
  }

  for (const pr of matching) {
    const prNum = String(pr.number);
    if (conclusion === 'success') {
      console.log(`CI passed for PR #${prNum} – squash-merging into ${SPRINT_BRANCH}`);
      gh(['pr', 'edit', prNum, '--remove-label', LABELS.fixNeeded], true);
      try {
        gh(['pr', 'merge', prNum, '--squash', '--delete-branch']);
      } catch (err) {
        console.error(`Auto-merge failed for PR #${prNum}: ${err.message}`);
        gh(['pr', 'edit', prNum, '--add-label', LABELS.fixNeeded], true);
        gh(
          [
            'pr',
            'comment',
            prNum,
            '--body',
            `CI war grün, aber Auto-Merge in \`${SPRINT_BRANCH}\` ist fehlgeschlagen (vermutlich Merge-Konflikt). Label \`${LABELS.fixNeeded}\` gesetzt – nächster Lauf aktualisiert den Branch.`,
          ],
          true
        );
        continue;
      }

      const refs = extractSprintIssues(`${pr.title}\n${pr.body}\n${pr.headRefName}`);
      for (const issueNum of refs) {
        const spec = SPRINT_ISSUES.find((s) => s.number === issueNum);
        const removeArgs = ['--remove-label', LABELS.inProgress];
        if (spec) removeArgs.push('--remove-label', readyLabelFor(spec.owner));
        gh(['issue', 'edit', String(issueNum), ...removeArgs, '--add-label', LABELS.done], true);
        gh(
          [
            'issue',
            'close',
            String(issueNum),
            '--comment',
            `Automatisch geschlossen nach erfolgreichem Merge von PR #${prNum} in \`${SPRINT_BRANCH}\` (${runUrl}).`,
          ],
          true
        );
      }
      unlockReadyIssues();
    } else if (conclusion === 'failure' || conclusion === 'timed_out') {
      console.log(`CI failed (${conclusion}) for PR #${prNum} – marking ${LABELS.fixNeeded}`);
      gh(['pr', 'edit', prNum, '--add-label', LABELS.fixNeeded], true);
      gh(
        [
          'pr',
          'comment',
          prNum,
          '--body',
          `PR Checks fehlgeschlagen (${conclusion}): ${runUrl}\nLabel \`${LABELS.fixNeeded}\` gesetzt – nächster Agent-Lauf repariert zuerst diesen PR.`,
        ],
        true
      );
    }
  }
}

function main() {
  const mode = process.argv[2];
  if (mode === 'pr') handlePrEvent();
  else if (mode === 'ci') handleCiCompleted();
  else if (mode === 'sync') unlockReadyIssues();
  else {
    console.error('Usage: node scripts/sprint-orchestrate.js <pr|ci|sync>');
    process.exit(1);
  }
}

main();
