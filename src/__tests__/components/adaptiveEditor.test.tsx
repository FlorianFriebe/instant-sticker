/** Protects the active editor draft across window and tool layout changes. */
import { expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { useEditorSettings } from '../../components/EditorScreen/useEditorSettings';
import { useWideEditor } from '../../components/EditorScreen/wide/useWideEditor';
import type { LoadedMedia } from '../../types';

it('keeps the selected text and unfinished draft across phone, tablet and side layouts', async () => {
  const media: LoadedMedia = {
    uri: '', kind: 'static', width: 512, height: 512, durationMs: 0, mimeType: 'image/png', textOnly: true,
  };
  const window = Dimensions.get('window');
  const screen = Dimensions.get('screen');
  const { result } = await renderHook(() => {
    const { memeTexts } = useEditorSettings(media);
    const layout = useWideEditor({ typing: memeTexts.editingId !== null });
    return { memeTexts, layout };
  });
  const id = result.current.memeTexts.editingId;
  if (!id) throw new Error('Expected the initial text to be selected');
  await act(() => result.current.memeTexts.setText(id, 'Entwurf'));
  try {
    for (const [width, height, frame] of [
      [599, 900, 'phone'], [600, 900, 'tall'], [839, 700, 'tall'], [840, 600, 'side'],
      [840, 840, 'tall'], [840, 420, 'phone'], [1200, 800, 'side'], [800, 1200, 'tall'], [390, 800, 'phone'],
    ] as const) {
      await act(() => {
        Dimensions.set({ window: { ...window, width, height }, screen });
      });
      expect(result.current.layout.frame).toBe(frame);
      expect(result.current.memeTexts.editingId).toBe(id);
      expect(result.current.memeTexts.texts[0]).toMatchObject({ id, text: 'Entwurf' });
    }
  } finally {
    await act(() => { Dimensions.set({ window, screen }); });
  }
});
