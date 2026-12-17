import { describe, expect, it } from '@jest/globals';
import { EditorLayout, Space, WideEditor } from '../theme';
import {
  GRID_STACK,
  PLAYBACK_GRID_SPANS,
  WIDE_CARD_STACK,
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
    for (const tab of ['Zuschnitt → Ecken füllen', 'Zuschnitt → Drehen', 'Zuschnitt → Rundung', 'Zuschnitt → Kontur']) {
      expect(GRID_TABS.find((t) => t.tab === tab)?.stack).toEqual(GRID_STACK);
    }
  });


  it('fits the equal tablet cards and playback row', () => {
    expect(stackHeight(WIDE_CARD_STACK) + 2 * Space.md).toBe(WideEditor.cardHeight);
    expect(PLAYBACK_GRID_SPANS.reduce((total, span) => total + span, 0)).toBe(12);
  });

  it('puts the layer card on the grid too', () => {
    expect(panelHeight(LAYER_CARD_STACK)).toBe(EditorLayout.toolsHeight);
  });
});
