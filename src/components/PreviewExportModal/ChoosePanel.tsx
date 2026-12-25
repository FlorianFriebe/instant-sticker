/** "Wohin damit?": filter, packs, emoji tag and the big save button. */
import { useState } from 'react';
import { Check } from '../../icons';
import type { StickerPackInfo } from '../../types';
import { EmojiPicker } from './EmojiPicker';
import { FlowButton } from './FlowButton';
import { filterPacks, type PackFilter } from './packFilter';
import { PackFilterRow, type FilterRowMode } from './PackFilterRow';
import { PackStrip } from './PackStrip';
import type { SaveTarget } from './targetPack';

interface ChoosePanelProps {
  /** Packs of the sticker's kind. */
  packs: StickerPackInfo[];
  target: SaveTarget;
  suggestedPackId: string | null;
  ownPackId: string | null;
  mosaic: number;
  selectedEmoji: string;
  suggestedEmojis: string[];
  onPickPack: (packId: string) => void;
  onCreatePack: (name: string) => void;
  onSelectEmoji: (emoji: string) => void;
  onSave: () => void;
}

export function ChoosePanel({
  packs,
  target,
  suggestedPackId,
  ownPackId,
  mosaic,
  selectedEmoji,
  suggestedEmojis,
  onPickPack,
  onCreatePack,
  onSelectEmoji,
  onSave,
}: ChoosePanelProps) {
  const [filter, setFilter] = useState<PackFilter>('room');
  const [mode, setMode] = useState<FilterRowMode>('filter');
  const [text, setText] = useState('');
  const openMode = (next: FilterRowMode) => {
    setText('');
    setMode(next);
  };
  const create = () => {
    const name = text.trim();
    if (!name) return;
    onCreatePack(name);
    setFilter('room');
    openMode('filter');
  };
  const shown = filterPacks(packs, {
    filter,
    query: mode === 'search' ? text : '',
    suggestedId: suggestedPackId,
    ownPackId,
  });
  return (
    <>
      <PackFilterRow
        mode={mode}
        filter={filter}
        text={text}
        onFilter={setFilter}
        onMode={openMode}
        onText={setText}
        onCreate={create}
      />
      <PackStrip
        packs={shown}
        selectedPackId={target.pack?.identifier ?? null}
        ownPackId={ownPackId}
        newName={target.pack ? null : target.name}
        mosaic={mosaic}
        onPick={onPickPack}
        onNewPack={() => openMode('new')}
      />
      <EmojiPicker selectedEmoji={selectedEmoji} suggested={suggestedEmojis} onSelectEmoji={onSelectEmoji} />
      <FlowButton
        label={`In „${target.name}“ speichern`}
        icon={(color) => <Check size={20} color={color} weight="bold" />}
        onPress={onSave}
      />
    </>
  );
}
