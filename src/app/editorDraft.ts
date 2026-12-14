/** Serializes native editor checkpoint operations and validates the stored envelope. */
import { WaStickerBridge } from '../native/waSticker';
import type { EditorDraft } from '../types';

let pending: Promise<void> = Promise.resolve();

export function queueEditorDraftOperation(action: () => Promise<void>): Promise<void> {
  const operation = pending.then(action);
  pending = operation.catch(() => undefined);
  return operation;
}

export function discardEditorDraft(id: string) {
  return queueEditorDraftOperation(() => WaStickerBridge.discardEditorDraft(id));
}

function object(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function isMedia(value: unknown): boolean {
  const media = object(value);
  return Boolean(media && typeof media.uri === 'string' && typeof media.width === 'number' &&
    typeof media.height === 'number' && ['static', 'gif', 'video'].includes(String(media.kind)));
}

export function parseEditorDraft(raw: string): EditorDraft {
  const value: unknown = JSON.parse(raw);
  const draft = object(value);
  const settings = object(draft?.settings);
  const picture = object(settings?.picture);
  const style = object(settings?.style);
  if (draft?.version !== 1 || typeof draft.id !== 'string' || typeof draft.galleryUri !== 'string' ||
    (draft.packId !== null && typeof draft.packId !== 'string') ||
    !isMedia(draft.original) || !isMedia(picture?.source) || !isMedia(picture?.base) ||
    !object(picture?.orientation) || !object(settings?.cutout) || !style ||
    !object(style.crop) || !object(style.look) || !Array.isArray(style.texts) || !Array.isArray(style.strokes)) {
    throw new Error('Die gespeicherte Bearbeitung ist unvollständig.');
  }
  return value as EditorDraft;
}
