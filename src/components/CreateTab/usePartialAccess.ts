/** Whether Android shares only single photos with the app; looks again whenever the app comes back. */
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { askForAllPhotos } from '../../app/photoAccess';
import { logHandledError } from '../../native/crashLog';
import { WaStickerBridge } from '../../native/waSticker';

/** `ready`: the first permission question is answered (before that there is nothing to look up). */
export function usePartialAccess(ready: boolean) {
  const [partial, setPartial] = useState(false);

  useEffect(() => {
    let live = true;
    const look = () =>
      WaStickerBridge.getMediaAccess()
        .then((access) => live && setPartial(access === 'partial'))
        .catch((e: unknown) => logHandledError('Foto-Zugriff prüfen', e));
    if (ready) void look();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void look();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [ready]);

  const allowAll = useCallback(async () => {
    try {
      setPartial((await askForAllPhotos()) === 'partial');
    } catch (e) {
      logHandledError('Alle Fotos erlauben', e);
    }
  }, []);

  return { shown: ready && partial, allowAll };
}
