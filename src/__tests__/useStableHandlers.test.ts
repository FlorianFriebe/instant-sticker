import { describe, expect, it } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import { useStableHandlers } from '../app/useStableHandlers';

describe('useStableHandlers', () => {
  it('keeps identity and calls the latest handler', async () => {
    const calls: string[] = [];
    const { result, rerender } = await renderHook(
      ({ tag }: { tag: string }) => useStableHandlers({ onTap: (n: number) => calls.push(`${tag}${n}`) }),
      { initialProps: { tag: 'a' } }
    );
    const first = result.current.onTap;
    await rerender({ tag: 'b' });
    expect(result.current.onTap).toBe(first);
    result.current.onTap(1);
    expect(calls).toEqual(['b1']);
  });
});
