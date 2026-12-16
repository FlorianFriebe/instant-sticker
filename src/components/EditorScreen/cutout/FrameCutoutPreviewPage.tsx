/** Plays the rendered video cut-out in a preview page without opening the save flow. */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WaStickerBridge } from '../../../native/waSticker';
import { useTheme } from '../../../ThemeContext';
import { Space } from '../../../theme';
import type { LoadedMedia, PreviewRenderResult, StickerStyleConfig } from '../../../types';
import { PreviewStage } from '../../PreviewExportModal/PreviewStage';
import { useFrameLoop } from '../../PreviewExportModal/useFrameLoop';
import { EditorButton } from '../../ui';
import { PageModal } from '../../ui/PageModal';
import { Text } from '../../ui/Text';

const EMPTY: string[] = [];

export function useCutoutPlayback(media: LoadedMedia, style: StickerStyleConfig) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PreviewRenderResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    if (busy) {
      setVisible(true);
      return;
    }
    setResult(null);
    setError(null);
    setVisible(true);
    setBusy(true);
    try {
      const preview = await WaStickerBridge.renderStickerPreview(media.uri, media.kind, style);
      if (preview.frames.length === 0) throw new Error('Die Vorschau enthält keine Bilder.');
      setResult(preview);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Die Vorschau konnte nicht geladen werden.');
    } finally {
      setBusy(false);
    }
  };

  return { visible, busy, result, error, open, close: () => setVisible(false) };
}

interface FrameCutoutPreviewPageProps {
  preview: ReturnType<typeof useCutoutPlayback>;
  once: boolean;
}

export function FrameCutoutPreviewPage({ preview, once }: FrameCutoutPreviewPageProps) {
  const { colors } = useTheme();
  const { visible, busy, result, error, close } = preview;
  const active = useFrameLoop(visible, result?.frames ?? EMPTY, result?.frameDurationMs ?? 0, once, result?.frameDurationsMs);
  return (
    <PageModal visible={visible} onRequestClose={close}>
      <SafeAreaView style={[styles.page, { backgroundColor: colors.bg }]}>
        {error ? (
          <View style={styles.error}>
            <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>{error}</Text>
          </View>
        ) : (
          <PreviewStage frames={result?.frames ?? EMPTY} activeFrameIdx={active} loading={busy} isAnimated showExportInfo={false} />
        )}
        <EditorButton grow={false} label="Zurück zum Editor" onPress={close} />
      </SafeAreaView>
    </PageModal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: Space.lg },
  error: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
