/** Wires the "Text" tab (Text / Stift / Sticker and the element strip) to the editor state. */
import { useState } from 'react';
import type { EditorSettings } from '../useEditorSettings';
import { PenMini, StickerMini, TextMini } from './LayerMinis';
import { ElementStrip } from './ElementStrip';
import { buildElements, tabOf, type CanvasElement } from './elementList';
import { LayerTools } from './LayerTools';
import { PenTools } from './PenTools';
import { StickerSources, type Source } from './StickerSources';
import { TextGrid } from './TextGrid';
import { TextTools } from './TextTools';
import { useRecentEmojis } from './useRecentEmojis';
import { isRatioLocked } from '../../CropCanvas/memeTextMath';
import { ElementMenuSheet } from './ElementMenuSheet';
import { ElementPopover } from './ElementPopover';
import type { WindowRect } from '../../../motion';

interface LayerPanelProps {
  s: EditorSettings;
  /** Photo: a moving text makes the sticker animated (hint under "Effekt"). */
  stillSource: boolean;
}

export function LayerPanel({ s, stillSource }: LayerPanelProps) {
  const texts = s.memeTexts;
  const art = s.art;
  const tab = art.layerTab;
  const selected = texts.selected;
  const [source, setSource] = useState<Source>('emoji');
  const [menuOpen, setMenuOpen] = useState(false);
  const [popover, setPopover] = useState<{ el: CanvasElement; at: WindowRect | null } | null>(null);
  const popEl = popover?.el;
  const popItem = popEl && popEl.kind !== 'line' ? (texts.texts.find((t) => t.id === popEl.id) ?? null) : null;
  const menuItem = menuOpen && tab !== 'pen' ? selected : null;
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

  return (
    <LayerTools
      tab={tab}
      strip={
        <>
          <ElementStrip
            elements={buildElements(texts.texts, art.strokes)}
            selectedId={tab === 'pen' ? null : texts.selectedId}
            selectedLine={art.selectedStroke}
            onSelect={select}
            onRemove={remove}
            onReorder={texts.moveLayerTo}
            fontOf={(id) => texts.texts.find((t) => t.id === id)?.style.font}
            onMenu={(el, at) => {
              select(el);
              setPopover({ el, at });
            }}
            onAdd={tab === 'text' && texts.canAdd ? texts.add : undefined}
            addLabel="Text hinzufügen"
          />
          <ElementPopover
            item={popItem}
            el={popItem ? (popover?.el ?? null) : null}
            anchor={popover?.at ?? null}
            font={popItem?.style.font}
            locked={popItem ? isRatioLocked(popItem) : true}
            canCopy={texts.canAdd}
            onClose={() => setPopover(null)}
            onCopy={() => popItem && texts.duplicate(popItem.id)}
            onDelete={() => popItem && texts.remove(popItem.id)}
            onPrecise={() => setMenuOpen(true)}
            onToggleLock={() => popItem && texts.toggleLock(popItem.id)}
            onToggleClip={() => popItem && texts.toggleClip(popItem.id)}
            onChange={(change) => popItem && texts.setLayerFlags(popItem.id, change)}
          />
          <ElementMenuSheet
            item={menuItem}
            canCopy={texts.canAdd}
            onClose={() => setMenuOpen(false)}
            onCopy={() => menuItem && texts.duplicate(menuItem.id)}
            onChange={(change) => menuItem && texts.setLayerFlags(menuItem.id, change)}
            onChangeBox={(box) => menuItem && texts.setBox(menuItem.id, box)}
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
          stillSource={stillSource}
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
