/**
 * "Google Drive" page (S1): a status card (state, last sync, packs, "Jetzt abgleichen" / "Konto"),
 * then how it syncs. Connecting shows "Wird verbunden …" at once; sign-in and the first sync run
 * in the background, the page never waits.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { lastSyncLabel, NEEDS_CONSENT_TEXT } from '../../app/driveSyncLogic';
import type { DriveSync } from '../../app/useDriveSync';
import { ArrowsClockwise, Check, CloudCheck, WifiHigh } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { SettingsRow } from '../SettingsRow';
import { Button } from '../ui';
import { Text } from '../ui/Text';
import { SettingsDivider, SettingsSection, SettingsSwitch } from './SettingsSection';

/** The time for "vor x Min.", fresh every half minute while the settings are open. */
export function useNow(visible: boolean, lastSync: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!visible) return;
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [visible, lastSync]);
  return now;
}

/** The runner is 30 % wide, so it travels the other 70 % of the track. */
const RUNNER_TRAVEL = 0.7;

/** Thin bar with a short orange piece running across while something happens. */
function WorkingBar() {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(0);
  const travel = useSharedValue(0);
  useEffect(() => {
    // Reduced motion: the piece rests in the middle.
    x.set(reduceMotion ? 0.5 : withRepeat(withTiming(1, { duration: Motion.workingBarMs }), -1, false));
    return () => cancelAnimation(x);
  }, [reduceMotion, x]);
  const run = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() * travel.get() }] }));
  return (
    <View
      onLayout={(e) => travel.set(e.nativeEvent.layout.width * RUNNER_TRAVEL)}
      style={[styles.track, { backgroundColor: colors.segment }]}
    >
      <Animated.View style={[styles.runner, { backgroundColor: colors.accent }, run]} />
    </View>
  );
}

/** Title and line under it on the status card. */
function cardText(sync: DriveSync, now: number): { title: string; sub: string; ok: boolean } {
  const packs = sync.packCount === 1 ? '1 Pack' : `${sync.packCount} Packs`;
  if (sync.connecting) return { title: 'Wird verbunden …', sub: 'Google-Anmeldung öffnet sich', ok: false };
  if (!sync.enabled) return { title: 'Aus', sub: 'Packs auf all deinen Geräten gleich', ok: false };
  if (sync.busy) return { title: 'Wird abgeglichen …', sub: sync.account ?? packs, ok: false };
  if (sync.error) return { title: sync.error, sub: sync.account ?? packs, ok: false };
  return { title: 'Abgeglichen', sub: `${lastSyncLabel(sync.lastSync, now)} · ${packs}`, ok: true };
}

interface DrivePageProps {
  visible: boolean;
  sync: DriveSync;
}

export function DrivePage({ visible, sync }: DrivePageProps) {
  const { colors } = useTheme();
  const now = useNow(visible, sync.lastSync);
  const text = cardText(sync, now);
  const working = sync.connecting || sync.busy;
  const ic = colors.textPrimary;
  return (
    <>
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.head}>
          <View style={[styles.logo, { backgroundColor: sync.enabled ? colors.accent : colors.segment }]}>
            <CloudCheck size={22} color={sync.enabled ? colors.accentOn : colors.textPrimary} weight="bold" />
          </View>
          <View style={styles.texts}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{text.title}</Text>
            <Text numberOfLines={1} style={[styles.sub, { color: colors.textSecondary }]}>
              {text.sub}
            </Text>
          </View>
          {text.ok ? <Check size={20} color={colors.success} weight="bold" /> : null}
        </View>
        {working ? <WorkingBar /> : null}
        {!sync.enabled && !sync.connecting ? (
          <Button label="Mit Google Drive verbinden" onPress={() => void sync.connect()} height={40} />
        ) : sync.enabled ? (
          <View style={styles.buttons}>
            <Button
              label={sync.error === NEEDS_CONSENT_TEXT ? 'Neu verbinden' : 'Jetzt abgleichen'}
              variant="secondary"
              height={40}
              icon={<ArrowsClockwise size={16} color={ic} weight="bold" />}
              disabled={working}
              style={styles.grow}
              onPress={() => void (sync.error === NEEDS_CONSENT_TEXT ? sync.connect() : sync.syncNow())}
            />
            <Button
              label="Konto"
              variant="secondary"
              height={40}
              disabled={working}
              onPress={() => void sync.connect()}
            />
          </View>
        ) : null}
      </View>

      <SettingsSection label="Wie">
        <SettingsRow
          icon={<CloudCheck size={18} color={ic} weight="bold" />}
          title="Automatisch abgleichen"
          subtitle="Beim Start, beim Zurückkommen und kurz nach jeder Änderung."
          right={
            <SettingsSwitch
              accessibilityLabel="Automatisch abgleichen"
              value={sync.enabled}
              onChange={(on) => void (on ? sync.connect() : sync.disconnect())}
            />
          }
        />
        <SettingsDivider />
        <SettingsRow
          icon={<WifiHigh size={18} color={ic} weight="bold" />}
          title="Nur im WLAN"
          subtitle="Mit mobilen Daten wartet der Abgleich."
          right={
            <SettingsSwitch
              accessibilityLabel="Nur im WLAN"
              value={sync.wifiOnly}
              onChange={(on) => void sync.setWifiOnly(on)}
            />
          }
        />
      </SettingsSection>
      <Text style={[styles.note, { color: colors.textSecondary }]}>
        Versteckter App-Ordner in deinem Google Drive. Nur diese App sieht ihn. Ein gelöschtes Pack verschwindet
        überall; wurde dasselbe Pack auf zwei Geräten geändert, kommen alle Sticker zusammen.
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radii.xl, padding: Space.lg, gap: Space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  logo: { width: 40, height: 40, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, minWidth: 0, gap: Space.xxs },
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  buttons: { flexDirection: 'row', gap: Space.sm },
  grow: { flex: 1 },
  track: { height: 4, borderRadius: Radii.pill, overflow: 'hidden' },
  runner: { position: 'absolute', top: 0, bottom: 0, width: '30%', borderRadius: Radii.pill },
  note: { paddingHorizontal: Space.xs, fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: FontSize.sm * 1.4 },
});
