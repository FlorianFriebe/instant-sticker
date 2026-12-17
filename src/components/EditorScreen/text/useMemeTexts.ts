import { useEffect, useRef, useState } from 'react';
import type { MemeTextBox, MemeTextItem, MemeTextStyle } from '../../../types';
import { hasContent, isRatioLocked, newTextBox, undistortBox } from '../../CropCanvas/memeTextMath';
import { DEFAULT_TEXT_STYLE, MAX_MEME_TEXTS } from '../editorOptions';
import { duplicateLayer, moveLayer, moveLayerTo } from './layerOrder';
import { isLine } from './lineMath';

/** Box of the first text on an empty canvas: centred, nearly the whole sticker. */
const TEXT_ONLY_BOX: MemeTextBox = { x: 0.5, y: 0.5, w: 0.9, h: 0.6 };
/** A new emoji layer: a third of the sticker, in the middle. */
const EMOJI_BOX: MemeTextBox = { x: 0.5, y: 0.5, w: 0.34, h: 0.34 };
/** A placed picture starts a bit larger than an emoji; it keeps its shape inside the box. */
const IMAGE_BOX: MemeTextBox = { x: 0.5, y: 0.5, w: 0.45, h: 0.45 };
const EMOJI_STYLE: MemeTextStyle = { ...DEFAULT_TEXT_STYLE, outlinePx: 0, bold: false, caps: false };
/** Style kept on line layers (they draw their own colour, #307). */
export const LINE_STYLE = EMOJI_STYLE;
/** How long "Gelöscht · Rückgängig" stays (#308). */
const UNDO_MS = 4000;

/** Texts, emojis and pictures count towards `MAX_MEME_TEXTS`; drawn lines do not. */
const countLayers = (list: MemeTextItem[]) => list.filter((t) => !isLine(t)).length;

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
  const full = countLayers(texts) >= MAX_MEME_TEXTS;
  /** Last element deleted with ✕ and where it was, for "Rückgängig" (#308). */
  const [removed, setRemoved] = useState<{ item: MemeTextItem; index: number } | null>(null);
  useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setRemoved(null), UNDO_MS);
    return () => clearTimeout(t);
  }, [removed]);
  const nextId = () => {
    counter.current += 1;
    return `t${counter.current}`;
  };

  const patch = (id: string, change: Partial<MemeTextItem>) =>
    setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, ...change } : t)));

  const add = () => {
    if (full) return;
    if (editingId) finishEditing();
    const id = nextId();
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
    if (full) return;
    if (editingId) finishEditing();
    const id = nextId();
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
    if (full) return;
    if (editingId) finishEditing();
    const id = nextId();
    setTexts((prev) => [
      ...prev,
      { id, text: '', image: uri, style: EMOJI_STYLE, box: IMAGE_BOX, stretch: { w: IMAGE_BOX.w, h: IMAGE_BOX.h } },
    ]);
    setSelectedId(id);
  };

  /** Takes an element away without the undo note (an empty text after typing). */
  const drop = (id: string) => {
    setTexts((prev) => prev.filter((t) => t.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
    setEditingId((cur) => (cur === id ? null : cur));
  };

  /** ✕ or "Löschen": gone at once, "Gelöscht · Rückgängig" brings it back (#308). */
  const remove = (id: string) => {
    const index = texts.findIndex((t) => t.id === id);
    const item = texts[index];
    if (item && hasContent(item)) setRemoved({ item, index });
    drop(id);
  };

  const undoRemove = () => {
    if (!removed) return;
    const { item, index } = removed;
    setRemoved(null);
    setTexts((prev) => (prev.some((t) => t.id === item.id) ? prev : [...prev.slice(0, index), item, ...prev.slice(index)]));
    setSelectedId(item.id);
  };

  /** "Stift": a new line on top, built with a fresh id (#307). */
  const addLine = (build: (id: string) => MemeTextItem) => {
    if (editingId) finishEditing();
    const item = build(nextId());
    setTexts((prev) => [...prev, item]);
    setSelectedId(item.line?.shape ? item.id : null);
  };

  /** Eraser and "Alles löschen": a new list of layers; `newId` gives ids for line pieces. */
  const updateLayers = (fn: (list: MemeTextItem[], newId: () => string) => MemeTextItem[]) => {
    const next = fn(texts, nextId);
    if (next === texts) return;
    setTexts(next);
    setSelectedId((cur) => (cur && next.some((t) => t.id === cur) ? cur : null));
  };

  /** Ends typing; a text left empty is removed. */
  const finishEditing = () => {
    const item = texts.find((t) => t.id === editingId);
    setEditingId(null);
    if (item && !hasContent(item)) drop(item.id);
  };

  const select = (id: string | null) => {
    if (editingId && editingId !== id) finishEditing();
    setSelectedId(id);
  };

  const edit = (id: string) => {
    setSelectedId(id);
    // A picture or a line has no words to type.
    const item = texts.find((t) => t.id === id);
    if (item?.image || item?.line) return;
    setEditingId(id);
  };

  const updateStyle = (change: Partial<MemeTextStyle>) => {
    const base = selected?.style ?? nextStyle;
    const style = { ...base, ...change };
    setNextStyle(style);
    if (selected && !isLine(selected)) patch(selected.id, { style });
  };

  /** "Mein Stil": the look for every text, now and for new ones. */
  const applyStyleToAll = (style: MemeTextStyle) => {
    setNextStyle(style);
    setTexts((prev) => prev.map((t) => (isLine(t) ? t : { ...t, style })));
  };

  /** "Mein Stil" with only some parts on: changes each text's style (and the next one's) with `fn`. */
  const patchAllStyles = (fn: (style: MemeTextStyle) => MemeTextStyle) => {
    setNextStyle((prev) => fn(prev));
    setTexts((prev) => prev.map((t) => (isLine(t) ? t : { ...t, style: fn(t.style) })));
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
    canAdd: !full,
    /** Look the style controls show: the selected text's, else the next new text's. */
    activeStyle: selected?.style ?? nextStyle,
    add,
    addEmoji,
    addImage,
    remove,
    removed: removed?.item ?? null,
    undoRemove,
    addLine,
    updateLayers,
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
    reorder: (id: string, index: number) => setTexts((prev) => moveLayerTo(prev, id, index)),
    /** Element menu "Kopie": a copy just above, slightly moved, selected. */
    duplicate: (id: string) => {
      const item = texts.find((t) => t.id === id);
      if (!item || (full && !isLine(item))) return;
      const copyId = nextId();
      setTexts((prev) => duplicateLayer(prev, id, copyId));
      setSelectedId(copyId);
    },
    /** Element menu: "Ausblenden", "Sperren", "Deckkraft". */
    setLayerFlags: (id: string, change: Pick<MemeTextItem, 'hidden' | 'pinned' | 'opacity' | 'flipX' | 'flipY'>) => patch(id, change),
    /** "Schere": cut this layer off at the picture's edge, or let it reach past it. */
    toggleClip: (id: string) => setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, clip: !t.clip } : t))),
    updateStyle,
  };
}

