import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  closeDialog,
  currentDialog,
  resetDialogsForTest,
  showDialog,
  showError,
  subscribeDialogs,
} from '../components/ui/appDialog';

describe('appDialog', () => {
  beforeEach(() => resetDialogsForTest());

  it('fills in one OK button and an info icon', () => {
    showDialog({ title: 'Hallo' });
    expect(currentDialog()).toMatchObject({ title: 'Hallo', message: '', tone: 'info', buttons: [{ label: 'OK' }] });
  });

  it('asks with a question icon when there is a choice', () => {
    showDialog({ title: 'Wirklich?', buttons: [{ label: 'Ja' }, { label: 'Nein', kind: 'secondary' }] });
    expect(currentDialog()?.tone).toBe('question');
  });

  it('shows errors with their text', () => {
    showError('Fehlgeschlagen', new Error('Kein Platz'));
    expect(currentDialog()).toMatchObject({ tone: 'error', message: 'Kein Platz' });
  });

  it('adds what to do about an error, but never twice', () => {
    showError('Datei nicht geöffnet', new Error('Kein Zugriff.'), 'Versuch es nochmal.');
    expect(currentDialog()?.message).toBe('Kein Zugriff.\n\nVersuch es nochmal.');
    resetDialogsForTest();
    showError('Datei nicht geöffnet', 'Kein Zugriff. Versuch es nochmal.', 'Versuch es nochmal.');
    expect(currentDialog()?.message).toBe('Kein Zugriff. Versuch es nochmal.');
  });

  it('queues dialogs and runs the pressed button after closing', () => {
    const pressed = jest.fn();
    const heard = jest.fn();
    const off = subscribeDialogs(heard);
    showDialog({ title: 'Eins', buttons: [{ label: 'Los', onPress: pressed }] });
    showDialog({ title: 'Zwei' });
    const first = currentDialog();
    expect(first?.title).toBe('Eins');
    closeDialog(first?.id ?? -1, first?.buttons[0]);
    expect(pressed).toHaveBeenCalledTimes(1);
    expect(currentDialog()?.title).toBe('Zwei');
    // A stale id (double tap) closes nothing.
    closeDialog(first?.id ?? -1);
    expect(currentDialog()?.title).toBe('Zwei');
    expect(heard).toHaveBeenCalledTimes(3);
    off();
  });
});
