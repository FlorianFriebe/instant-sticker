/** Small pure helpers: widget requests and German number formatting in the editor. */
import { describe, expect, it } from '@jest/globals';
import { parseWidgetRequest } from '../components/widgetRequest';
import {
  formatNumber,
  formatSeconds,
  formatSpeed,
  formatTime,
} from '../components/EditorScreen/crop/editorFormat';

describe('parseWidgetRequest', () => {
  it('opens a tab or one sticker', () => {
    expect(parseWidgetRequest('create')).toEqual({ kind: 'tab', tab: 'create' });
    expect(parseWidgetRequest('packs')).toEqual({ kind: 'tab', tab: 'packs' });
    expect(parseWidgetRequest('sticker:p1:a:b.webp')).toEqual({ kind: 'sticker', packId: 'p1', fileName: 'a:b.webp' });
  });

  it('ignores anything else', () => {
    for (const v of [null, 3, 'settings', 'sticker:', 'sticker::a.webp', 'sticker:p1:']) {
      expect(parseWidgetRequest(v)).toBeNull();
    }
  });
});

describe('editorFormat', () => {
  it('formats numbers the German way', () => {
    expect(formatSpeed(1.25)).toBe('1,25×');
    expect(formatSpeed(1)).toBe('1×');
    expect(formatSpeed(0.5)).toBe('0,5×');
    expect(formatSeconds(2400)).toBe('2,4 s');
    expect(formatSeconds(-5)).toBe('0,0 s');
    expect(formatNumber(10.5)).toBe('10,5');
    expect(formatNumber(24)).toBe('24');
    expect(formatTime(1270, 2)).toBe('0:01,27');
    expect(formatTime(1270, 1)).toBe('0:01,3');
    expect(formatTime(61500, 1)).toBe('1:01,5');
  });

});
