/**
 * Tab rail of the tablet side panel, at the outer screen edge under the thumb: back, home, "Mein Stil",
 * the editor tabs (icon over name), and undo / redo at the bottom.
 */
import type React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowArcLeft, ArrowArcRight, CaretLeft, Star } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space, WideControl, WideEditor } from '../../../theme';
import { Text } from '../../ui/Text';
import type { EditorMode } from '../editorOptions';
import { LayerDots, ModeDots, modeFace } from '../ModeBar';
import type { LayerTab } from '../text/LayerTools';

const ICON = 22;

interface SideRailProps {
  mode: EditorMode;
  modes: EditorMode[];
  onSelectMode: (mode: EditorMode) => void;
  /** Text / Stift / Sticker on the "Text" tab; a tap on the open one moves on. */
  layerTab?: LayerTab;
  cropPage?: number;
  /** Home: always asks "Bearbeitung verlassen?" before the editor closes. */
  onHome: () => void;
  onStyle: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

function RailButton({
  label,
  icon,
  onPress,
  active = false,
  disabled = false,
  showLabel = false,
  badge,
}: {
  label: string;
  icon: (color: string) => React.ReactNode;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  showLabel?: boolean;
  badge?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const fg = active ? colors.accent : colors.textPrimary;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={showLabel ? 'tab' : 'button'}
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      style={[styles.item, { opacity: disabled ? 0.35 : 1 }]}
    >
      <View style={[styles.pill, { backgroundColor: active ? colors.accentSurface : 'transparent' }]}>
        {icon(fg)}
        {badge}
      </View>
      {showLabel ? (
        <Text
          numberOfLines={1}
          style={[
            styles.label,
            { color: active ? colors.textPrimary : colors.textSecondary, fontFamily: active ? Fonts.semibold : Fonts.medium },
          ]}
        >
          {label}
        </Text>
      ) : null}
    </PressableScale>
  );
}

export function SideRail(p: SideRailProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.rail, { backgroundColor: colors.sheet }]}>
      <RailButton label="Bearbeitung verlassen" icon={(c) => <CaretLeft size={ICON} color={c} weight="bold" />} onPress={p.onHome} />
      <RailButton label="Mein Stil" icon={(c) => <Star size={ICON} color={c} weight="bold" />} onPress={p.onStyle} />
      <View style={[styles.line, { backgroundColor: colors.line }]} />
      <View style={styles.modes} accessibilityRole="tablist">
        {p.modes.map((m) => {
          const { Glyph, label } = modeFace(m, p.layerTab);
          return (
            <RailButton
              key={m}
              label={label}
              badge={m === 'text' && p.layerTab ? <LayerDots side tab={p.layerTab} active={m === p.mode} /> : m === "crop" && p.cropPage !== undefined ? <ModeDots side count={2} index={p.cropPage} active={m === p.mode} /> : undefined}
              showLabel
              active={m === p.mode}
              icon={(c) => <Glyph size={ICON} color={m === p.mode ? colors.accent : c} weight="bold" />}
              onPress={() => p.onSelectMode(m)}
            />
          );
        })}
      </View>
      <View style={styles.spacer} />
      <RailButton
        label="Rückgängig"
        disabled={!p.canUndo}
        icon={(c) => <ArrowArcLeft size={ICON} color={c} weight="bold" />}
        onPress={p.onUndo}
      />
      <RailButton
        label="Wiederholen"
        disabled={!p.canRedo}
        icon={(c) => <ArrowArcRight size={ICON} color={c} weight="bold" />}
        onPress={p.onRedo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { width: WideEditor.railWidth, alignItems: 'center', paddingVertical: Space.md, gap: Space.xs },
  modes: { gap: Space.xs, alignItems: 'center' },
  item: { alignItems: 'center', gap: Space.xxs, minWidth: WideControl.height, paddingVertical: Space.xxs },
  pill: {
    width: 56,
    height: WideControl.height - Space.xs,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: FontSize.xs },
  line: { width: 40, height: StyleSheet.hairlineWidth, marginVertical: Space.xs },
  spacer: { flex: 1 },
});
