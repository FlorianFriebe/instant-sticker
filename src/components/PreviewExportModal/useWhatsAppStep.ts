/** Whether WhatsApp has taken the pack of the sticker that was just saved. */
import { useState } from 'react';
import { haptic } from '../../motion';
import type { CreateStickerResult } from '../../types';

export type WhatsAppState = 'idle' | 'asking' | 'added' | 'declined';

/** [activate] opens WhatsApp's dialog and resolves true once WhatsApp confirms. */
export function useWhatsAppStep(
  result: CreateStickerResult | null,
  activate: (packId: string) => Promise<boolean>
) {
  // Kept with its result, so the next sticker starts from "idle" again: even a pack WhatsApp
  // already has is sent again, because WhatsApp often misses the new sticker otherwise.
  const [last, setLast] = useState<{ result: CreateStickerResult; state: WhatsAppState } | null>(null);
  const state: WhatsAppState = result && last?.result === result ? last.state : 'idle';

  const send = async () => {
    if (!result || state === 'asking' || state === 'added') return;
    setLast({ result, state: 'asking' });
    const ok = await activate(result.packIdentifier).catch(() => false);
    if (ok) haptic('success');
    setLast({ result, state: ok ? 'added' : 'declined' });
  };
  return { state, send };
}
