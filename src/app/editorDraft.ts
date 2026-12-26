/** Serializes native editor checkpoint operations and validates the stored envelope. */
import { WaStickerBridge } from '../native/waSticker';
import type { EditorDraft, EditorSoundDraft } from '../types';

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

/** Points of a tempo or volume curve; missing is fine. */
function isCurve(value: unknown): boolean {
  return value === undefined || (Array.isArray(value) && value.every((entry) => {
    const point = object(entry);
    return Number.isFinite(point?.ms) && Number.isFinite(point?.value);
  }));
}

function isSoundDraft(value: unknown): value is EditorSoundDraft {
  const sound = object(value);
  const placement = object(sound?.placement);
  const extras = object(sound?.extras);
  const finite = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
  return Boolean(sound && ['off', 'original', 'file', 'recording'].includes(String(sound.source)) &&
    (sound.uri === null || typeof sound.uri === 'string') &&
    (sound.baked === undefined || typeof sound.baked === 'boolean') &&
    finite(sound.volume) && isCurve(sound.volumePoints) && placement && typeof placement.linked === 'boolean' &&
    finite(placement.shiftMs) && finite(placement.fromMs) && finite(placement.toMs) &&
    extras && finite(extras.fadeInMs) && finite(extras.fadeOutMs) && finite(extras.pitch) &&
    (extras.clear === undefined || typeof extras.clear === 'boolean') &&
    (extras.effect === undefined || ['echo', 'phone', 'robot'].includes(String(extras.effect))) &&
    typeof extras.normalize === 'boolean' && typeof extras.denoise === 'boolean');
}

export function parseEditorDraft(raw: string): EditorDraft {
  const value: unknown = JSON.parse(raw);
  const draft = object(value);
  const settings = object(draft?.settings);
  const picture = object(settings?.picture);
  const style = object(settings?.style);
  if (draft?.version !== 1 || typeof draft.id !== 'string' || typeof draft.galleryUri !== 'string' ||
    (draft.packId !== null && typeof draft.packId !== 'string') ||
    (draft.replaceFileName !== undefined && typeof draft.replaceFileName !== 'string') ||
    !isMedia(draft.original) || !isMedia(picture?.source) || !isMedia(picture?.base) ||
    !object(picture?.orientation) || !object(settings?.cutout) || !style ||
    !object(style.crop) || !object(style.look) || !Array.isArray(style.texts) || !Array.isArray(style.strokes)) {
    throw new Error('Die gespeicherte Bearbeitung ist unvollständig.');
  }
  const parsed = value as EditorDraft;
  // A corrupt optional sound setting must not prevent the original picture project from opening.
  if (parsed.sound !== undefined && !isSoundDraft(parsed.sound)) delete parsed.sound;
  if (!isCurve(style.tempoPoints)) delete parsed.settings.style.tempoPoints;
  return parsed;
}
