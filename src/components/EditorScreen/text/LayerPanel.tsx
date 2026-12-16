/** Wires the "Text" tab (Text / Stift / Sticker and the element strip) to the editor state. */
import { useState } from 'react';
import type { EditorSettings } from '../useEditorSettings';
import { PenMini, StickerMini, TextMini } from './LayerMinis';
import { ElementStrip } from './ElementStrip';
import { buildElements, tabOf, type CanvasElement } from './elementList';
import { LayerTools, type LayerTab } from './LayerTools';
import { PenTools } from './PenTools';
import { StickerSources, type Source } from './StickerSources';
import { TextGrid } from './TextGrid';
import { TextTools } from './TextTools';
import { useRecentEmojis } from './useRecentEmojis';
import { LayerCard } from './LayerCard';

/** Grey hint in the empty element strip, per tab (#272 T2). */
const EMPTY_HINT: Record<LayerTab, string> = {
  text: 'Tippe +, um Text hinzuzufügen',
  pen: 'Noch keine Linie, einfach aufs Bild malen',
  // K1: the strip is hidden in Sticker while nothing is on the sticker.
  sticker: '',
};

interface LayerPanelProps {
  s: EditorSettings;
}

export function LayerPanel({ s }: LayerPanelProps) {
  const texts = s.memeTexts;
  const art = s.art;
  const tab = art.layerTab;
  const [source, setSource] = useState<Source>('emoji');
  /** Long press on a chip: the layer card replaces the tools and follows the selected layer. */
  const [cardOpen, setCardOpen] = useState(false);
  // A tap on an empty spot of the picture deselects the layer and closes the card.
  if (cardOpen && !texts.selectedId) setCardOpen(false);
  const cardItem = cardOpen ? texts.texts.find((t) => t.id === texts.selectedId) ?? null : null;
  const order = cardItem ? texts.texts.indexOf(cardItem) : -1;
  const emojis = useRecentEmojis(tab);
  const addEmoji = (e: string) => {
    texts.addEmoji(e);
    emojis.remember(e);
  };
  const drawWith = (hex: string) => {
    art.setPenColor(hex);
    art.setEraser(null);
  };

  const select = (el: CanvasElement) => {
    const target = tabOf(el);
    if (el.kind === 'line') {
      texts.select(null);
      art.setSelectedStroke(el.index === art.selectedStroke ? null : el.index);
    } else {
      art.setSelectedStroke(null);
      // A second tap on the selected text opens the keyboard, as on the canvas.
      if (el.kind === 'text' && el.id === texts.selectedId && tab === 'text') texts.edit(el.id);
      else texts.select(el.id);
    }
    if (target !== tab) art.setLayerTab(target);
  };
  const remove = (el: CanvasElement) => {
    if (el.kind === 'line') art.removeStroke(el.index);
    else texts.remove(el.id);
  };

  if (cardItem) {
    const goTo = (i: number) => {
      const next = texts.texts[i];
      if (next) texts.select(next.id);
    };
    return (
      <LayerCard
        item={cardItem}
        index={order}
        count={texts.texts.length}
        onPrev={() => goTo(order - 1)}
        onNext={() => goTo(order + 1)}
        onDone={() => setCardOpen(false)}
        canCopy={texts.canAdd}
        onCopy={() => texts.duplicate(cardItem.id)}
        onDelete={() => {
          texts.remove(cardItem.id);
          setCardOpen(false);
        }}
        isBack={order <= 0}
        isFront={order === texts.texts.length - 1}
        onMove={(dir) => texts.moveLayer(cardItem.id, dir)}
        onChange={(change) => texts.setLayerFlags(cardItem.id, change)}
        onChangeBox={(box) => texts.setBox(cardItem.id, box)}
        onToggleRatio={() => texts.toggleLock(cardItem.id)}
        onToggleClip={() => texts.toggleClip(cardItem.id)}
        onBegin={s.history.beginStep}
        onEnd={s.history.endStep}
        aspect={(s.crop.width * s.source.width) / (s.crop.height * s.source.height)}
      />
    );
  }

  const elements = buildElements(texts.texts, art.strokes);
  return (
    <LayerTools
      tab={tab}
      showStrip={tab !== 'sticker' || elements.length > 0}
      strip={
        <>
          <ElementStrip
            elements={elements}
            selectedId={tab === 'pen' ? null : texts.selectedId}
            selectedLine={art.selectedStroke}
            onSelect={select}
            onRemove={remove}
            onReorder={(id, index) => {
              s.history.checkpoint();
              texts.reorder(id, index);
            }}
            onMenu={(layer) => {
              texts.finishEditing();
              texts.select(layer.id);
              art.setSelectedStroke(null);
              setCardOpen(true);
            }}
            onAdd={tab === 'text' && texts.canAdd ? texts.add : undefined}
            addLabel="Text hinzufügen"
            emptyHint={EMPTY_HINT[tab]}
          />
        </>
      }
      text={
        <TextTools
          textStyle={texts.activeStyle}
          onChangeTextStyle={texts.updateStyle}
          open={s.textColorOpen}
          onToggleOpen={s.setTextColorOpen}
          recentColors={s.recentColors}
          onRememberColor={s.rememberColor}
        />
      }
      pen={
        <PenTools
          penColor={art.penColor}
          onSelectPenColor={art.setPenColor}
          penSize={art.penSize}
          onChangePenSize={art.setPenSize}
          eraser={art.eraser}
          onSelectEraser={art.setEraser}
          eraserSize={art.eraserSize}
          onChangeEraserSize={art.setEraserSize}
          brush={art.penBrush}
          onSelectBrush={art.setPenBrush}
          shape={art.penShape}
          onToggleShape={art.togglePenShape}
          strokeCount={art.strokes.length}
          onRemoveLast={art.removeLastStroke}
          onClear={art.clearStrokes}
          recentColors={s.recentColors}
          onRememberColor={s.rememberColor}
        />
      }
      sticker={
        <StickerSources
          canAdd={texts.canAdd}
          onAddEmoji={texts.addEmoji}
          onAddImage={texts.addImage}
          source={source}
          onSource={setSource}
        />
      }
      cards={{
        onGrow: art.setLayerTab,
        text: (
          <TextGrid
            textStyle={texts.activeStyle}
            onChangeTextStyle={texts.updateStyle}
            target={s.textColorOpen}
            onTarget={s.setTextColorOpen}
            recentColors={s.recentColors}
            onRememberColor={s.rememberColor}
          />
        ),
        minis: {
          text: (
            <TextMini
              canAdd={texts.canAdd}
              onAdd={() => {
                texts.add();
                art.setLayerTab('text');
              }}
              color={texts.activeStyle.color}
              onSelectColor={(hex) => texts.updateStyle({ color: hex })}
              recentColors={s.recentColors}
              onRememberColor={s.rememberColor}
            />
          ),
          pen: (
            <PenMini
              size={art.penSize}
              onChangeSize={art.setPenSize}
              color={art.penColor}
              onSelectColor={drawWith}
              recentColors={s.recentColors}
              onRememberColor={s.rememberColor}
            />
          ),
          sticker: (
            <StickerMini
              onSource={(next) => {
                setSource(next);
                art.setLayerTab('sticker');
              }}
              recent={emojis.recent}
              canAdd={texts.canAdd}
              onAddEmoji={addEmoji}
            />
          ),
        },
      }}
    />
  );
}
