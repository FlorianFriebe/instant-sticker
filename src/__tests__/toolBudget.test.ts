import { describe, expect, it } from '@jest/globals';
import { Control, EditorLayout, WideControl } from '../theme';
import {
  GRID_STACK,
  PLAYBACK_GRID_SPANS,
  tabletRowHeight,
  GRID_TABS,
  LAYER_CARD_STACK,
  LAYER_STACKS,
  panelHeight,
  stackHeight,
  STICKER_EMPTY_STACK,
} from '../components/EditorScreen/toolBudget';

describe('toolBudget', () => {
  it('adds rows and gaps', () => {
    expect(stackHeight({ rows: [], gap: 10 })).toBe(0);
    expect(stackHeight({ rows: [34, 34], gap: 10 })).toBe(78);
  });

  it('builds the grid so it fills the fixed tool height exactly (#272)', () => {
    expect(panelHeight(GRID_STACK)).toBe(EditorLayout.toolsHeight);
  });

  it.each(Object.entries(LAYER_STACKS))('%s never runs below the fixed tool height', (_, stack) => {
    expect(stackHeight(stack)).toBeLessThanOrEqual(EditorLayout.toolsHeight);
  });

  it.each(GRID_TABS.filter((t) => t.issue === null))('$tab sits on the grid and ends exactly at the bottom', ({ stack }) => {
    expect(stack).not.toBeNull();
    expect(panelHeight(stack!)).toBe(EditorLayout.toolsHeight);
  });

  it('names an issue for every tab that is not on the grid yet', () => {
    for (const t of GRID_TABS) {
      if (t.issue !== null) expect(t.issue).toBeGreaterThanOrEqual(273);
      else expect(t.stack).not.toBeNull();
    }
    expect(GRID_TABS.map((t) => t.tab)).toContain('Text');
  });

  it('fits four emoji rows into Sticker while the strip is hidden (#279)', () => {
    expect(panelHeight(STICKER_EMPTY_STACK)).toBeLessThanOrEqual(EditorLayout.toolsHeight);
    expect(STICKER_EMPTY_STACK.rows[0]).toBeGreaterThan(LAYER_STACKS.sticker.rows[1]!);
  });

  it('gives corner fill, rotation and outlines the exact grid height', () => {
    for (const tab of ['Zuschnitt → Ecken füllen', 'Zuschnitt → Rundung', 'Zuschnitt → Kontur']) {
      expect(GRID_TABS.find((t) => t.tab === tab)?.stack).toEqual(GRID_STACK);
    }
  });


  it('gives rotation a double-height angle row', () => {
    const stack = GRID_TABS.find((t) => t.tab === 'Zuschnitt → Drehen')!.stack!;
    expect(stack.rows).toHaveLength(4);
    expect(panelHeight(stack)).toBe(EditorLayout.toolsHeight);
  });

  it('fits the equal tablet cards and playback row', () => {
    expect(tabletRowHeight(200)).toBe(WideControl.height);
    expect(tabletRowHeight(240)).toBe(54);
    expect(tabletRowHeight(400)).toBe(Control.tabletMaxRow);
    expect(PLAYBACK_GRID_SPANS.reduce((total, span) => total + span, 0)).toBe(12);
  });

  it('puts the layer card on the grid too', () => {
    expect(panelHeight(LAYER_CARD_STACK)).toBe(EditorLayout.toolsHeight);
  });
});
