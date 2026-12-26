/** App-wide dialogs in the app's own design, called like Alert.alert (shown by DialogHost). */
import { errorMessage } from '../../errorMessage';

/** Sets the round icon above the title. */
export type DialogTone = 'info' | 'success' | 'error' | 'question' | 'sound';

export interface DialogButton {
  label: string;
  onPress?: () => void;
  /** primary = orange (default), secondary = grey, danger = red. */
  kind?: 'primary' | 'secondary' | 'danger';
}

export interface DialogRequest {
  title: string;
  message?: string;
  tone?: DialogTone;
  /** Top to bottom; none = one "OK". */
  buttons?: DialogButton[];
}

/** A request with its buttons filled in, as DialogHost draws it. */
export interface ShownDialog extends Required<Omit<DialogRequest, 'message'>> {
  message: string;
  id: number;
}

type Listener = () => void;

let queue: ShownDialog[] = [];
let nextId = 1;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

/** The dialog on screen, or null. */
export function currentDialog(): ShownDialog | null {
  return queue[0] ?? null;
}

export function subscribeDialogs(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Shows a dialog; one at a time, later ones wait until the one before is closed. */
export function showDialog(request: DialogRequest): void {
  const buttons = request.buttons && request.buttons.length > 0 ? request.buttons : [{ label: 'OK' }];
  const tone = request.tone ?? (buttons.length > 1 ? 'question' : 'info');
  queue = [...queue, { title: request.title, message: request.message ?? '', tone, buttons, id: nextId++ }];
  emit();
}

/** Closes the dialog on screen (button or back) and runs the button's action. */
export function closeDialog(id: number, button?: DialogButton): void {
  if (queue[0]?.id !== id) return;
  queue = queue.slice(1);
  emit();
  button?.onPress?.();
}

export const showInfo = (title: string, message?: string) => showDialog({ title, message, tone: 'info' });
export const showSuccess = (title: string, message?: string) => showDialog({ title, message, tone: 'success' });
/**
 * A failure: the title says what did not work, the message is the error's text (native rejections
 * included), then `tip` says what to do about it, unless the text already says so.
 */
export function showError(title: string, err: unknown, tip?: string): void {
  const reason = typeof err === 'string' ? err : errorMessage(err);
  showDialog({ title, message: tip && !reason.includes(tip) ? `${reason}\n\n${tip}` : reason, tone: 'error' });
}

/** Only for tests: forget every dialog. */
export function resetDialogsForTest(): void {
  queue = [];
  emit();
}
