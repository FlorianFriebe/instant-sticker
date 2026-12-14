/// <reference types="node" />
/** Tests the Stability Sprint dependency graph, issue reference parsing, rate-limit detection, and night window helper. */
import { describe, expect, it } from '@jest/globals';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const sprintGraph = require('../../scripts/sprint-graph') as {
  SPRINT_BRANCH: string;
  LABELS: {
    readyClaude: string;
    readyCodex: string;
    inProgress: string;
    fixNeeded: string;
    blocked: string;
    done: string;
  };
  SPRINT_ISSUES: { number: number; code: string; owner: 'claude' | 'codex'; deps: number[] }[];
  readyLabelFor: (agent: 'claude' | 'codex') => string;
  extractSprintIssues: (text: string) => number[];
  issuesToUnlock: (
    map: Map<number, { state: 'OPEN' | 'CLOSED'; labels: string[] }>
  ) => { number: number; owner: string; label: string }[];
  isRateLimitOutput: (text: string) => boolean;
  inHourWindow: (hour: number, windowSpec: string | null) => boolean;
};

describe('sprint-graph', () => {
  it('defines all nine Stability Sprint issues with valid dependencies', () => {
    const numbers = new Set(sprintGraph.SPRINT_ISSUES.map((i) => i.number));
    expect(sprintGraph.SPRINT_BRANCH).toBe('sprint/stability');
    expect(sprintGraph.SPRINT_ISSUES).toHaveLength(9);
    for (const item of sprintGraph.SPRINT_ISSUES) {
      for (const dep of item.deps) {
        expect(numbers.has(dep)).toBe(true);
        expect(dep).toBeLessThan(item.number);
      }
    }
  });

  it('extracts issue numbers from #NNN and SPxx codes without duplicates', () => {
    expect(sprintGraph.extractSprintIssues('feat(sp03): fix gestures (Closes #192)')).toEqual([192]);
    expect(sprintGraph.extractSprintIssues('codex/sp02-191 + follow-up #193')).toEqual([191, 193]);
    expect(sprintGraph.extractSprintIssues('unrelated PR #190')).toEqual([]);
  });

  it('unlocks only open issues whose dependencies are all closed and not already active', () => {
    const map = new Map<number, { state: 'OPEN' | 'CLOSED'; labels: string[] }>();
    for (const item of sprintGraph.SPRINT_ISSUES) {
      map.set(item.number, { state: 'OPEN', labels: [] });
    }
    // #191 blocked, #193 closed, #192 in progress -> #195 should unlock for codex even while #191 is blocked.
    map.set(191, { state: 'OPEN', labels: [sprintGraph.LABELS.blocked] });
    map.set(192, { state: 'OPEN', labels: [sprintGraph.LABELS.inProgress] });
    map.set(193, { state: 'CLOSED', labels: [sprintGraph.LABELS.done] });

    expect(sprintGraph.issuesToUnlock(map)).toEqual([
      { number: 195, owner: 'codex', label: sprintGraph.LABELS.readyCodex },
    ]);
  });

  it('does not unlock blocked or already-ready issues', () => {
    const map = new Map<number, { state: 'OPEN' | 'CLOSED'; labels: string[] }>([
      [191, { state: 'OPEN', labels: [sprintGraph.LABELS.readyCodex] }],
      [192, { state: 'OPEN', labels: [sprintGraph.LABELS.blocked] }],
      [193, { state: 'OPEN', labels: [sprintGraph.LABELS.readyCodex] }],
    ]);
    expect(sprintGraph.issuesToUnlock(map)).toEqual([]);
  });

  it('unlocks #199 only once #191-#198 are all closed', () => {
    const map = new Map<number, { state: 'OPEN' | 'CLOSED'; labels: string[] }>();
    for (const item of sprintGraph.SPRINT_ISSUES) {
      map.set(item.number, { state: item.number === 199 ? 'OPEN' : 'CLOSED', labels: [] });
    }
    expect(sprintGraph.issuesToUnlock(map)).toEqual([
      { number: 199, owner: 'codex', label: sprintGraph.LABELS.readyCodex },
    ]);
  });

  it('detects common Claude/Codex rate-limit messages', () => {
    expect(sprintGraph.isRateLimitOutput('Error: 5-hour usage limit reached, try again at 04:00')).toBe(true);
    expect(sprintGraph.isRateLimitOutput('HTTP 429 Too Many Requests')).toBe(true);
    expect(sprintGraph.isRateLimitOutput('You hit your limit on Claude Pro')).toBe(true);
    expect(sprintGraph.isRateLimitOutput('All 42 tests passed cleanly')).toBe(false);
  });

  it('evaluates midnight-wrapping and daytime hour windows accurately', () => {
    expect(sprintGraph.inHourWindow(23, '23-08')).toBe(true);
    expect(sprintGraph.inHourWindow(3, '23-08')).toBe(true);
    expect(sprintGraph.inHourWindow(8, '23-08')).toBe(false);
    expect(sprintGraph.inHourWindow(15, '23-08')).toBe(false);
    expect(sprintGraph.inHourWindow(10, '09-17')).toBe(true);
    expect(sprintGraph.inHourWindow(18, '09-17')).toBe(false);
    expect(sprintGraph.inHourWindow(12, null)).toBe(true);
  });
});
