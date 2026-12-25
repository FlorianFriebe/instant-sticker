/**
 * "Freistellen" for photos: "Motiv" cuts out and changes what stays, "Rand" sets outline,
 * smoothness, background and the scissor.
 */
import React, { useEffect, useState } from 'react';
import { useToolCards } from '../../ui/controlSize';
import { CutoutPrompt } from './CutoutPrompt';
import { CutoutTabs, type CutoutTab } from './CutoutTabs';
import { EdgeTools } from './EdgeTools';
import { SubjectTools } from './SubjectTools';
import type { CutoutState } from './useCutout';

interface CutoutToolsProps {
  cutout: CutoutState;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

export const CutoutTools: React.FC<CutoutToolsProps> = ({ cutout, recentColors, onRememberColor }) => {
  const [tab, setTab] = useState<CutoutTab>('subject');
  const cards = useToolCards();
  const { on, setShowOriginal } = cutout;

  useEffect(() => {
    if (!on || (!cards && tab !== 'subject')) setShowOriginal(false);
  }, [on, cards, tab, setShowOriginal]);

  useEffect(() => () => setShowOriginal(false), [setShowOriginal]);

  return (
    <CutoutTabs
      tab={tab}
      onTab={(next) => {
        // The pen belongs to "Motiv"; under "Rand" the picture can be moved and zoomed freely.
        if (next === 'edge') cutout.putPenDown();
        setTab(next);
      }}
      subject={<SubjectTools cutout={cutout} />}
      edge={
        on ? (
          <EdgeTools cutout={cutout} recentColors={recentColors} onRememberColor={onRememberColor} />
        ) : (
          <CutoutPrompt
            busy={cutout.searchState === 'busy'}
            none={cutout.searchState === 'none'}
            onCut={() => void cutout.cutAll()}
          />
        )
      }
    />
  );
};
