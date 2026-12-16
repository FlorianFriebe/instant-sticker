import { useRef, useState } from 'react';
import type { MemeTextBox, MemeTextItem, MemeTextStyle } from '../../../types';
import { hasContent, isRatioLocked, newTextBox, undistortBox } from '../../CropCanvas/memeTextMath';
import { DEFAULT_TEXT_STYLE, MAX_MEME_TEXTS } from '../editorOptions';
import { duplicateLayer, moveLayer, moveLayerTo } from './layerOrder';

/** Box of the first text on an empty canvas: centred, nearly the whole sticker. */
const TEXT_ONLY_BOX: MemeTextBox = { x: 0.5, y: 0.5, w: 0.9, h: 0.6 };
/** A new emoji layer: a third of the sticker, in the middle. */
const EMOJI_BOX: MemeTextBox = { x: 0.5, y: 0.5, w: 0.34, h: 0.34 };
/** A placed picture starts a bit larger than an emoji; it keeps its shape inside the box. */
const IMAGE_BOX: MemeTextBox = { x: 0.5, y: 0.5, w: 0.45, h: 0.45 };
const EMOJI_STYLE: MemeTextStyle = { ...DEFAULT_TEXT_STYLE, outlinePx: 0, bold: false, caps: false };

/**
 * The sticker's meme texts: a list where each text has its own look and box.
 * Style changes go to the selected text; with nothing selected they set the
 * look of the next new text. `editingId` is the text whose keyboard is open.
 */
export function useMemeTexts(startWithText = false, restored?: MemeTextItem[]) {
  // "Nur Text": one large text in the middle, keyboard open.
  const [texts, setTexts] = useState<MemeTextItem[]>(() =>
    restored ?? (startWithText
      ? [{ id: 't0', text: '', style: DEFAULT_TEXT_STYLE, box: TEXT_ONLY_BOX, stretch: { w: TEXT_ONLY_BOX.w, h: TEXT_ONLY_BOX.h } }]
      : [])
  );
  const [selectedId, setSelectedId] = useState<string | null>(startWithText ? 't0' : null);
  const [editingId, setEditingId] = useState<string | null>(startWithText ? 't0' : null);
  const [nextStyle, setNextStyle] = useState<MemeTextStyle>(DEFAULT_TEXT_STYLE);
  const counter = useRef(Math.max(0, ...(restored ?? []).map(({ id }) => Number(id.slice(1)) || 0)));

  const selected = texts.find((t) => t.id === selectedId) ?? null;

  const patch = (id: string, change: Partial<MemeTextItem>) =>
    setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, ...change } : t)));

  const add = () => {
    if (texts.length >= MAX_MEME_TEXTS) return;
    if (editingId) finishEditing();
    counter.current += 1;
    const id = `t${counter.current}`;
    const box = newTextBox(texts.length);
    const item: MemeTextItem = {
      id,
      text: '',
      style: selected?.style ?? nextStyle,
      box,
      stretch: { w: box.w, h: box.h },
    };
    setTexts((prev) => [...prev, item]);
    setSelectedId(id);
    setEditingId(id);
  };

  /** "Text → Sticker": an emoji as its own layer in the middle, no outline, selected. */
  const addEmoji = (emoji: string) => {
    if (texts.length >= MAX_MEME_TEXTS) return;
    if (editingId) finishEditing();
    counter.current += 1;
    const id = `t${counter.current}`;
    const item: MemeTextItem = {
      id,
      text: emoji,
      style: EMOJI_STYLE,
      box: EMOJI_BOX,
      stretch: { w: EMOJI_BOX.w, h: EMOJI_BOX.h },
    };
    setTexts((prev) => [...prev, item]);
    setSelectedId(id);
  };

  /** "Text → Sticker → Galerie / Meine Sticker": a picture as its own layer in the middle, selected. */
  const addImage = (uri: string) => {
    if (texts.length >= MAX_MEME_TEXTS) return;
    if (editingId) finishEditing();
    counter.current += 1;
    const id = `t${counter.current}`;
    setTexts((prev) => [
      ...prev,
      { id, text: '', image: uri, style: EMOJI_STYLE, box: IMAGE_BOX, stretch: { w: IMAGE_BOX.w, h: IMAGE_BOX.h } },
    ]);
    setSelectedId(id);
  };

  const remove = (id: string) => {
    setTexts((prev) => prev.filter((t) => t.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
    setEditingId((cur) => (cur === id ? null : cur));
  };

  /** Ends typing; a text left empty is removed. */
  const finishEditing = () => {
    const item = texts.find((t) => t.id === editingId);
    setEditingId(null);
    if (item && !hasContent(item)) remove(item.id);
  };

  const select = (id: string | null) => {
    if (editingId && editingId !== id) finishEditing();
    setSelectedId(id);
  };

  const edit = (id: string) => {
    setSelectedId(id);
    // A picture has no words to type.
    if (texts.find((t) => t.id === id)?.image) return;
    setEditingId(id);
  };

  const updateStyle = (change: Partial<MemeTextStyle>) => {
    const base = selected?.style ?? nextStyle;
    const style = { ...base, ...change };
    setNextStyle(style);
    if (selected) patch(selected.id, { style });
  };

  /** "Mein Stil": the look for every text, now and for new ones. */
  const applyStyleToAll = (style: MemeTextStyle) => {
    setNextStyle(style);
    setTexts((prev) => prev.map((t) => ({ ...t, style })));
  };

  /** "Mein Stil" with only some parts on: changes each text's style (and the next one's) with `fn`. */
  const patchAllStyles = (fn: (style: MemeTextStyle) => MemeTextStyle) => {
    setNextStyle((prev) => fn(prev));
    setTexts((prev) => prev.map((t) => ({ ...t, style: fn(t.style) })));
  };

  /** Undo/redo: puts back a whole list; the selection stays if its text still exists. */
  const replaceAll = (next: MemeTextItem[]) => {
    setTexts(next);
    setEditingId(null);
    setSelectedId((cur) => (cur && next.some((t) => t.id === cur) ? cur : null));
  };

  return {
    applyStyleToAll,
    patchAllStyles,
    replaceAll,
    texts,
    selected,
    selectedId,
    editingId,
    canAdd: texts.length < MAX_MEME_TEXTS,
    /** Look the style controls show: the selected text's, else the next new text's. */
    activeStyle: selected?.style ?? nextStyle,
    add,
    addEmoji,
    addImage,
    remove,
    select,
    edit,
    finishEditing,
    setText: (id: string, text: string) => patch(id, { text }),
    setBox: (id: string, box: MemeTextBox) => patch(id, { box }),
    /**
     * Chain: opening it lets the side handles pull the text out of shape;
     * closing it puts the text back into its own shape at the same width.
     */
    toggleLock: (id: string) =>
      setTexts((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          return isRatioLocked(t) ? { ...t, locked: false } : { ...t, locked: true, box: undistortBox(t) };
        })
      ),
    /** Element menu: one step to the front (+1) or back (-1). */
    moveLayer: (id: string, dir: -1 | 1) => setTexts((prev) => moveLayer(prev, id, dir)),
    /** Strip: drag a layer by its grip to drawing place `to` (0 = back). */
    moveLayerTo: (id: string, to: number) => setTexts((prev) => moveLayerTo(prev, id, to)),
    /** Element menu "Kopie": a copy just above, slightly moved, selected. */
    duplicate: (id: string) => {
      if (texts.length >= MAX_MEME_TEXTS) return;
      counter.current += 1;
      const copyId = `t${counter.current}`;
      setTexts((prev) => duplicateLayer(prev, id, copyId));
      setSelectedId(copyId);
    },
    /** Element menu: "Ausblenden", "Sperren", "Deckkraft". */
    setLayerFlags: (id: string, change: Pick<MemeTextItem, 'hidden' | 'pinned' | 'opacity'>) => patch(id, change),
    /** "Schere": cut this layer off at the picture's edge, or let it reach past it. */
    toggleClip: (id: string) => setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, clip: !t.clip } : t))),
    updateStyle,
  };
}

