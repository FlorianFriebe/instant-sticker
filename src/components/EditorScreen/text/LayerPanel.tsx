/** Wires the "Text" tab (Text / Stift / Sticker and the element strip) to the editor state. */
import type { EditorSettings } from '../useEditorSettings';
import { ElementStrip } from './ElementStrip';
import { buildElements, tabOf, type CanvasElement } from './elementList';
import { LayerTools } from './LayerTools';
import { PenTools } from './PenTools';
import { StickerSources } from './StickerSources';
import { TextTools } from './TextTools';
import { isRatioLocked } from '../../CropCanvas/memeTextMath';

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
      onSelectTab={(t) => {
        if (t !== 'pen') art.setSelectedStroke(null);
        art.setLayerTab(t);
      }}
      strip={
        <ElementStrip
          elements={buildElements(texts.texts, art.strokes)}
          selectedId={tab === 'pen' ? null : texts.selectedId}
          selectedLine={art.selectedStroke}
          onSelect={select}
          onRemove={remove}
          locked={selected ? isRatioLocked(selected) : true}
          onToggleLock={() => {
            if (selected) texts.toggleLock(selected.id);
          }}
          clipped={selected?.clip === true}
          onToggleClip={() => {
            if (selected) texts.toggleClip(selected.id);
          }}
          onAdd={tab === 'text' && texts.canAdd ? texts.add : undefined}
          addLabel="Text hinzufügen"
        />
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
      sticker={<StickerSources canAdd={texts.canAdd} onAddEmoji={texts.addEmoji} onAddImage={texts.addImage} />}
    />
  );
}
