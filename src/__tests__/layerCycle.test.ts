import { describe, expect, it } from '@jest/globals';
import { layerIndex, layerLabel, nextLayerTab } from '../components/EditorScreen/text/layerCycle';

describe('layerCycle', () => {
  it('cycles Text, Stift, Sticker and back', () => {
    expect(nextLayerTab('text')).toBe('pen');
    expect(nextLayerTab('pen')).toBe('sticker');
    expect(nextLayerTab('sticker')).toBe('text');
  });

  it('names and positions each sub-tab', () => {
    expect(layerLabel('pen')).toBe('Stift');
    expect(layerIndex('text')).toBe(0);
    expect(layerIndex('sticker')).toBe(2);
  });
});
