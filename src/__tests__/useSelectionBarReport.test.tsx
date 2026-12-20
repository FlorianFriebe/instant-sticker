import { describe, expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import type { SelectionBarState } from '../components/CreateTab/selectionBarLogic';
import { useSelectionBarReport } from '../components/CreateTab/useSelectionBarReport';
import type { MediaKind } from '../types';

type Report = (state: SelectionBarState | null) => void;

async function setup(kinds: MediaKind[], busy = false) {
  const report = jest.fn<Report>();
  const onCancel = jest.fn();
  const view = await renderHook(
    (props: { kinds: MediaKind[]; busy: boolean }) =>
      useSelectionBarReport({ ...props, onCancel, onSingle: jest.fn(), onAnimation: jest.fn(), report }),
    { initialProps: { kinds, busy } }
  );
  return { report, onCancel, ...view };
}

describe('useSelectionBarReport', () => {
  it('reports null without a selection and the model with one', async () => {
    const { report, rerender } = await setup([]);
    expect(report).toHaveBeenLastCalledWith(null);
    await rerender({ kinds: ['static', 'static'], busy: false });
    const state = report.mock.lastCall?.[0];
    expect(state?.model.primary).toBe('animation');
    expect(state?.busy).toBe(false);
  });

  it('reports busy and keeps the same handlers object', async () => {
    const { report, rerender } = await setup(['static', 'static']);
    const first = report.mock.lastCall?.[0];
    await rerender({ kinds: ['static', 'static'], busy: true });
    const second = report.mock.lastCall?.[0];
    expect(second?.busy).toBe(true);
    expect(second?.handlers).toBe(first?.handlers);
  });

  it('clears the bar when the gallery unmounts', async () => {
    const { report, unmount } = await setup(['static']);
    await unmount();
    expect(report).toHaveBeenLastCalledWith(null);
  });
});
