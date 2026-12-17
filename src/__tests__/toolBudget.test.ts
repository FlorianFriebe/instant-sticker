import { describe, expect, it } from '@jest/globals';
import { CropDial, EditorLayout, ToolGrid } from '../theme';
import {
  CROP_STACK,
  GRID_STACK,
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

  it('lets the Zuschnitt dial take the head row and two grid rows (#273)', () => {
    expect(CropDial.height).toBe(GRID_STACK.rows[0]! + 2 * (GRID_STACK.rows[1]! + GRID_STACK.gap));
    expect(CROP_STACK.rows).toHaveLength(ToolGrid.rows - 1);
  });

  it('puts the layer card on the grid too', () => {
    expect(panelHeight(LAYER_CARD_STACK)).toBe(EditorLayout.toolsHeight);
  });
});
