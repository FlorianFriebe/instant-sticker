import { describe, expect, it } from '@jest/globals';
import { EditorLayout } from '../theme';
import { LAYER_CARD_STACK, LAYER_STACKS, stackHeight } from '../components/EditorScreen/toolBudget';

describe('toolBudget', () => {
  it('adds rows and gaps', () => {
    expect(stackHeight({ rows: [], gap: 10 })).toBe(0);
    expect(stackHeight({ rows: [34, 34], gap: 10 })).toBe(78);
  });

  it.each(Object.entries(LAYER_STACKS))('%s fits into the fixed tool height', (_, stack) => {
    expect(stackHeight(stack)).toBeLessThanOrEqual(EditorLayout.toolsHeight);
  });

  it('fits the layer card into the fixed tool height', () => {
    expect(stackHeight(LAYER_CARD_STACK)).toBeLessThanOrEqual(EditorLayout.toolsHeight);
  });
});
