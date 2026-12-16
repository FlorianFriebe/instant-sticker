/** every real UI building block on one page, light theme. */
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Icons from '../../src/icons';
import { Text, TextInput } from '../../src/components/ui/Text';
import {
  Button, Card, ChainButton, Chip, EditorButton, GlassButton, SegmentedTabs, ScrubRuler,
  StickerFangIcon, StickerTile, Toast, ToolRow, ToolRows, ToolCard, ToolCardGrid,
} from '../../src/components/ui';
import { ControlSizeProvider } from '../../src/components/ui/controlSize';
import { SectionTitle } from '../../src/components/ui/SectionTitle';
import { SkeletonGrid, SkeletonPackCards } from '../../src/components/ui/Skeleton';
import { ProgressRing } from '../../src/components/PreviewExportModal/ProgressRing';
import { StatusPill } from '../../src/components/PacksTab/StatusPill';
import { UndoBar } from '../../src/components/PacksTab/UndoBar';
import { SettingsRow } from '../../src/components/SettingsRow';
import { SettingsSection, SettingsSwitch, SettingsDivider } from '../../src/components/Settings/SettingsSection';
import { StickerFangToggle } from '../../src/components/CreateTab/StickerFangToggle';
import { BottomNav } from '../../src/components/BottomNav';
import { ToolDial } from '../../src/components/EditorScreen/ToolDial';
import { ModeBar } from '../../src/components/EditorScreen/ModeBar';
import { CornerIcon, RingIcon, ScissorIcon } from '../../src/components/EditorScreen/ToolIcons';
import { ColorPanel } from '../../src/components/EditorScreen/color/ColorPanel';
import { CORNER_RULER, BORDER_RULER } from '../../src/components/EditorScreen/editorOptions';
import { Control, Fonts, FontSize, LightColors as c, Space } from '../../src/theme';
import { ThemeProvider } from '../../src/ThemeContext';

const noop = () => undefined;
const S = ({ id, children, pad = true, bg }: { id: string; children: React.ReactNode; pad?: boolean; bg?: string }) => (
  <View testID={id} style={[st.sec, pad && st.pad, bg ? { backgroundColor: bg } : null]}>{children}</View>
);
const Row = ({ children }: { children: React.ReactNode }) => <View style={st.row}>{children}</View>;
const Cap = ({ children }: { children: string }) => <Text style={st.cap}>{children}</Text>;

function Blocks() {
  const [seg, setSeg] = useState<'a' | 'b'>('a');
  const [seg2, setSeg2] = useState<'f' | 'l'>('f');
  const [r1, setR1] = useState(10.5);
  const [r2, setR2] = useState(12);
  const [sw, setSw] = useState(true);
  const [color, setColor] = useState<string | null>('#FFFFFF');
  const icons = Object.entries(Icons) as [string, React.ComponentType<{ size: number; color: string; weight?: string }>][];
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ paddingBottom: 200 }}>
      <S id="buttons" bg={c.sheet}>
        <Button label="Weiter" onPress={noop} />
        <Button label="Zu WhatsApp" variant="secondary" onPress={noop} />
        <Button label="Pack löschen" variant="danger" onPress={noop} />
        <Button label="Original löschen" variant="text" onPress={noop} />
        <Button label="Mit Icon" icon={<Icons.DownloadSimple size={20} color={c.accentOn} weight="bold" />} onPress={noop} />
        <Button label="Lädt" loading onPress={noop} />
        <Button label="Deaktiviert" disabled onPress={noop} />
        <Row><Button label="Klein 40" height={40} onPress={noop} /><Button label="Klein grau" height={40} variant="secondary" onPress={noop} /></Row>
      </S>
      <S id="glass" bg={c.header}>
        <Row>
          <GlassButton onAccent icon={<Icons.Plus size={22} color={c.headerText} weight="bold" />} onPress={noop} accessibilityLabel="Plus" />
          <GlassButton onAccent icon={<Icons.GearSix size={22} color={c.headerText} />} onPress={noop} accessibilityLabel="Zahnrad" />
          <GlassButton onAccent disabled icon={<Icons.GearSix size={22} color={c.headerText} />} onPress={noop} accessibilityLabel="aus" />
        </Row>
      </S>
      <S id="glasslight">
        <Row>
          <GlassButton icon={<Icons.CaretLeft size={22} color={c.textPrimary} weight="bold" />} onPress={noop} accessibilityLabel="Zurück" />
          <GlassButton icon={<Icons.ShareNetwork size={20} color={c.textPrimary} />} onPress={noop} accessibilityLabel="Teilen" />
          <GlassButton icon={<Icons.PencilSimple size={20} color={c.textPrimary} />} onPress={noop} accessibilityLabel="Bearbeiten" />
          <GlassButton size={36} icon={<Icons.X size={18} color={c.textPrimary} weight="bold" />} onPress={noop} accessibilityLabel="Klein" />
        </Row>
      </S>
      <S id="fang" bg={c.header}>
        <StickerFangToggle running onToggle={noop} />
        <View style={{ height: Space.md }} />
        <StickerFangToggle running={false} onToggle={noop} />
      </S>
      <S id="editorbtn" bg={c.sheet}>
        <ToolRows>
          <ToolRow label="Wahl"><EditorButton label="Auto" grow /><EditorButton label="Voll" grow /><EditorButton label="Frei" selected grow /></ToolRow>
          <ToolRow label="Icon"><EditorButton icon={(col) => <Icons.Sparkle size={16} color={col} weight="fill" />} label="Mit Icon" grow /><EditorButton icon={(col) => <Icons.ArrowClockwise size={16} color={col} />} label="Gewählt" selected grow /></ToolRow>
          <ToolRow label="Klapp"><EditorButton swatch="#FFFFFF" label="Text" drop grow /><EditorButton swatch="#252525" label="Kontur 4 px" drop grow /></ToolRow>
          <ToolRow label="Eckig"><EditorButton square label="B" selected /><EditorButton square label="i" /><EditorButton square label="U" /><EditorButton square label="AA" /><EditorButton label="Aus" disabled grow /></ToolRow>
          <ToolRow label="Hoch"><EditorButton stacked icon={(col) => <Icons.Prohibit size={18} color={col} />} label="Aus" selected grow /><EditorButton stacked icon={(col) => <Icons.WaveSine size={18} color={col} />} label="Wackeln" grow /><EditorButton stacked icon={(col) => <Icons.Heartbeat size={18} color={col} />} label="Puls" grow /></ToolRow>
        </ToolRows>
      </S>
      <S id="ruler" bg={c.sheet}>
        <ToolRows>
          <ToolRow label="Rundung"><ScrubRuler compact value={r1} {...CORNER_RULER} onChange={setR1} format={(v) => `${v.toLocaleString('de-DE')} %`} resetValue={CORNER_RULER.reset} accessibilityLabel="Rundung" /></ToolRow>
          <ToolRow label="Dicke"><ScrubRuler compact value={r2} {...BORDER_RULER} onChange={setR2} format={(v) => `${v} px`} resetValue={0} accessibilityLabel="Dicke" /></ToolRow>
        </ToolRows>
      </S>
      <S id="rulerbig" bg={c.sheet}>
        <ScrubRuler value={r1} {...CORNER_RULER} onChange={setR1} format={(v) => `${v.toLocaleString('de-DE')} %`} caption="Rundung" resetValue={CORNER_RULER.reset} accessibilityLabel="Rundung groß" />
      </S>
      <S id="color" bg={c.sheet}>
        <ToolRows>
          <ToolRow label="Farbe"><ColorPanel id="a" value={color} onSelect={setColor} slots={7} size={Control.swatch} recent={[]} onRemember={noop} /></ToolRow>
          <ToolRow label="Hinter"><ColorPanel id="b" value={null} onSelect={noop} allowNone none="transparent" swatches={[{ label: 'Weiß', hex: '#FFFFFF' }, { label: 'Schwarz', hex: '#111111' }, { label: 'Orange', hex: '#FF6117' }]} size={Control.swatch} recent={[]} onRemember={noop} /></ToolRow>
        </ToolRows>
      </S>
      <S id="dial" bg={c.sheet}>
        <ModeBar mode="crop" onSelectMode={noop} modes={['crop', 'text', 'look', 'cutout', 'trim']} layerTab="text" />
        <View style={{ height: Space.md }} />
        <ToolDial active="crop" onSelect={noop} items={[
          { key: 'crop', label: 'Zuschnitt', value: 'Frei', icon: (col) => <Icons.Crop size={22} color={col} /> },
          { key: 'rot', label: 'Drehen', value: '0°', icon: (col) => <Icons.ArrowClockwise size={22} color={col} /> },
          { key: 'round', label: 'Rundung', value: '10,5 %', icon: (col) => <CornerIcon size={22} color={col} /> },
          { key: 'ring', label: 'Kontur', value: 'Aus', icon: (col) => <RingIcon size={22} color={col} /> },
        ]} />
      </S>
      <S id="segmented">
        <SegmentedTabs options={[{ value: 'a', label: 'Pack-Liste' }, { value: 'b', label: 'Alle Sticker' }]} value={seg} onChange={setSeg} />
        <View style={{ height: Space.md }} />
        <SegmentedTabs height={36} options={[{ value: 'f', label: 'Filter', icon: (col: string) => <Icons.Sliders size={14} color={col} /> }, { value: 'l', label: 'Licht', icon: (col: string) => <Icons.Sun size={14} color={col} /> }] as never} value={seg2} onChange={setSeg2} />
      </S>
      <S id="chips">
        <Row><Chip label="Alle" selected /><Chip label="Screens" /><Chip label="Videos & GIFs" /><Chip label="Favoriten" icon={<Icons.Heart size={14} color={c.textPrimary} />} /></Row>
      </S>
      <S id="pills">
        <Row><StatusPill active activeLabel="In WhatsApp" pendingLabel="Noch nicht in WhatsApp" /><StatusPill active={false} activeLabel="In WhatsApp" pendingLabel="Noch nicht in WhatsApp" /></Row>
      </S>
      <S id="switch">
        <SettingsSection label="Schalter">
          <SettingsRow icon={<Icons.Vibrate size={20} color={c.textPrimary} />} title="Vibration" subtitle="Dezent bei Reglern und Speichern" right={<SettingsSwitch value={sw} onChange={setSw} />} />
          <SettingsDivider />
          <SettingsRow icon={<Icons.Moon size={20} color={c.textPrimary} />} title="Aus-Zustand" subtitle="Pille weiß mit „Aus“" right={<SettingsSwitch value={false} onChange={noop} />} />
          <SettingsDivider />
          <SettingsRow icon={<Icons.Star size={20} color={c.textPrimary} />} title="Unterseite" subtitle="Zeile mit Pfeil" right={<Icons.CaretRight size={18} color={c.textSecondary} />} onPress={noop} />
        </SettingsSection>
      </S>
      <S id="fields" bg={c.sheet}>
        <Cap>Textfeld wie in „Neues Pack“</Cap>
        <TextInput style={st.input} value="Lieblinge" onChangeText={noop} />
        <TextInput style={st.input} placeholder="Pack-Name" placeholderTextColor={c.textSecondary} />
      </S>
      <S id="tiles">
        <Row>
          <StickerTile uri="/mock/st0.png" size={84} />
          <StickerTile uri="/mock/st1.png" size={84} selected />
          <StickerTile uri="/mock/st2.png" size={84} />
        </Row>
      </S>
      <S id="cards">
        <Card><Text style={st.h}>Card</Text><Text style={st.p}>Weiße Fläche, Radius 24, kein Schatten.</Text></Card>
        <View style={{ height: Space.md }} />
        <ControlSizeProvider wide columns={2} cards><ToolCardGrid>
          <ToolCard title="Rundung" value="10,5 %" icon={(col) => <CornerIcon size={18} color={col} />}><Text style={st.p}>ToolCard (Tablet)</Text></ToolCard>
          <ToolCard title="Kontur" value="Aus" icon={(col) => <RingIcon size={18} color={col} />}><Text style={st.p}>Inhalt</Text></ToolCard>
        </ToolCardGrid></ControlSizeProvider>
      </S>
      <S id="progress" bg={c.sheet}>
        <Row>
          <ProgressRing size={96} progress={0.35} durationMs={1}><Text style={st.h}>35 %</Text></ProgressRing>
          <ProgressRing size={96} progress={0.8} durationMs={1}><Text style={st.h}>80 %</Text></ProgressRing>
          <ProgressRing size={96} progress={1} durationMs={1}><Icons.Check size={32} color={c.accent} weight="bold" /></ProgressRing>
        </Row>
      </S>
      <S id="skeleton">
        <SkeletonGrid columns={4} rows={2} tileSize={80} gap={6} />
        <View style={{ height: Space.md }} />
        <SkeletonPackCards count={2} />
      </S>
      <S id="toast" pad={false}>
        <View style={{ padding: 16 }}><Toast message="3 Sticker kopiert" actionLabel="Ansehen" onAction={noop} /></View>
      </S>
      <S id="undo" pad={false}>
        <View style={{ height: 210, overflow: 'hidden' }}><UndoBar message="Sticker gelöscht" startedAt={Date.now()} durationMs={5000} onUndo={noop} /></View>
      </S>
      <S id="nav" pad={false}>
        <View style={{ height: 100 }}><BottomNav active="create" onSelect={noop} /></View>
      </S>
      <S id="nav2" pad={false}>
        <View style={{ height: 100 }}><BottomNav active="packs" onSelect={noop} /></View>
      </S>
      <S id="misc" bg={c.sheet}>
        <Row>
          <ChainButton locked onToggle={noop} size={34} />
          <ChainButton locked={false} onToggle={noop} size={34} />
          <StickerFangIcon size={28} color={c.accent} />
          <StickerFangIcon size={28} color={c.accent} variant="outline" />
          <CornerIcon size={24} color={c.textPrimary} />
          <RingIcon size={24} color={c.textPrimary} />
          <ScissorIcon size={24} color={c.textPrimary} />
          <ScissorIcon size={24} color={c.textPrimary} crossed />
        </Row>
        <SectionTitle>Abschnittstitel</SectionTitle>
      </S>
      <S id="type" bg={c.sheet}>
        {(['hero', 'headline', 'display', 'title', 'xl', 'lg', 'md', 'body', 'sm', 'xs', 'tiny', 'micro'] as const).map((k) => (
          <Text key={k} style={{ fontFamily: Fonts.semibold, fontSize: FontSize[k], color: c.textPrimary, marginBottom: 4 }}>{k} · {FontSize[k]} · Sticker aus allem</Text>
        ))}
        {(['regular', 'medium', 'semibold', 'bold'] as const).map((k) => (
          <Text key={k} style={{ fontFamily: Fonts[k], fontSize: FontSize.xl, color: c.textPrimary, marginTop: 4 }}>Inter {k}</Text>
        ))}
        {[['Meme', 'Oswald-SemiBold'], ['Klar', 'Inter-SemiBold'], ['Serif', 'Lora-SemiBold'], ['Hand', 'Kalam-Bold'], ['Rund', 'Nunito-ExtraBold']].map(([n, f]) => (
          <Text key={n} style={{ fontFamily: f, fontSize: FontSize.display, color: c.textPrimary, marginTop: 4 }}>{n}: Wenn der Kaffee leer ist</Text>
        ))}
      </S>
      <S id="icons" bg={c.sheet}>
        <View style={st.iconGrid}>
          {icons.map(([n, I]) => (
            <View key={n} style={st.iconCell}><I size={24} color={c.textPrimary} /><Text style={st.iconName}>{n}</Text></View>
          ))}
        </View>
      </S>
    </ScrollView>
  );
}

export default function Showcase() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <Blocks />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const st = StyleSheet.create({
  sec: { marginBottom: 2, gap: 10 },
  pad: { padding: 16 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  cap: { fontFamily: Fonts.medium, fontSize: FontSize.sm, color: c.textSecondary },
  h: { fontFamily: Fonts.semibold, fontSize: FontSize.xl, color: c.textPrimary },
  p: { fontFamily: Fonts.regular, fontSize: FontSize.body, color: c.textSecondary },
  input: { height: 52, borderRadius: 16, borderWidth: 2, borderColor: c.accent, backgroundColor: c.segment, paddingHorizontal: 14, fontFamily: Fonts.semibold, fontSize: FontSize.xl, color: c.textPrimary },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  iconCell: { width: '25%', alignItems: 'center', paddingVertical: 10, gap: 4 },
  iconName: { fontFamily: Fonts.regular, fontSize: FontSize.micro, color: c.textSecondary },
});
