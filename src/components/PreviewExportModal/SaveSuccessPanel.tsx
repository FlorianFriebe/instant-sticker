import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowSquareOut,
  Check,
  CheckCircle,
  House,
  Trash,
} from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { CreateStickerResult } from '../../types';

interface SaveSuccessPanelProps {
  result: CreateStickerResult;
  canDeleteOriginal: boolean;
  originalDeleted: boolean;
  onOpenWhatsApp: () => void;
  onDone: () => void;
  onDeleteOriginal: () => void;
}

/** Shown after saving: pack name, size, WhatsApp hint and follow-up actions. */
export const SaveSuccessPanel: React.FC<SaveSuccessPanelProps> = ({
  result,
  canDeleteOriginal,
  originalDeleted,
  onOpenWhatsApp,
  onDone,
  onDeleteOriginal,
}) => (
  <View style={styles.successBox}>
    <View style={styles.successHeader}>
      <CheckCircle size={22} color={Colors.accent} weight="fill" />
      <View style={{ flex: 1 }}>
        <Text style={styles.successTitle}>
          Gespeichert in „{result.packName}“
        </Text>
        <Text style={styles.successSub}>
          {Math.max(1, Math.round(result.sizeBytes / 1024))} KB
          {result.animated ? ` · ${result.frameCount} Frames` : ''}
          {result.needsWhatsAppActivation
            ? ' · In WhatsApp kurz „Hinzufügen“ bestätigen'
            : ' · Falls in WA nicht sofort sichtbar: kurz Sticker → „+“ tippen'}
        </Text>
      </View>
    </View>

    <View style={styles.successActions}>
      <Pressable onPress={onOpenWhatsApp} style={styles.waBtn}>
        <ArrowSquareOut size={16} color={Colors.accentOn} weight="bold" />
        <Text style={styles.waBtnText}>WhatsApp öffnen</Text>
      </Pressable>
      <Pressable onPress={onDone} style={styles.nextBtn}>
        <House size={16} color={Colors.textPrimary} weight="bold" />
        <Text style={styles.nextBtnText}>Fertig</Text>
      </Pressable>
    </View>

    {canDeleteOriginal && (
      <Pressable
        onPress={onDeleteOriginal}
        disabled={originalDeleted}
        style={[styles.deleteOriginalBtn, originalDeleted && { opacity: 0.55 }]}
      >
        {originalDeleted ? (
          <Check size={14} color={Colors.accent} weight="bold" />
        ) : (
          <Trash size={14} color={Colors.textSecondary} weight="regular" />
        )}
        <Text style={styles.deleteOriginalText}>
          {originalDeleted
            ? 'Original aus Galerie entfernt'
            : 'Original aus Galerie löschen'}
        </Text>
      </Pressable>
    )}
  </View>
);

const styles = StyleSheet.create({
  successBox: {
    gap: Space.md,
    backgroundColor: Colors.bg,
    borderRadius: Radii.lg,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  successTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  successSub: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    lineHeight: 17,
    marginTop: 2,
  },
  successActions: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  waBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingVertical: Space.md,
    borderRadius: Radii.md,
  },
  waBtnText: {
    color: Colors.accentOn,
    fontSize: FontSize.body,
    fontWeight: FontWeight.heavy,
  },
  nextBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Space.md,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtnText: {
    color: Colors.textPrimary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
  deleteOriginalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    backgroundColor: Colors.surface,
  },
  deleteOriginalText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
});
