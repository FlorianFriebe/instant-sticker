/** Which part of the app is on screen while the editor opens, stands open and closes over it. */
import { useState } from 'react';

/** `entering` / `leaving`: the pages show behind the moving editor; `open`: it covers them completely. */
type EditorStage = 'closed' | 'entering' | 'open' | 'leaving';

interface EditorCover {
  /** The pages were on screen when the editor opened, so it may move in over them. */
  opensOverApp: boolean;
  /** The pages are mounted: once seen they stay, so the gallery keeps its place and its pictures. */
  mounted: boolean;
  /** The pages are drawn. Under the open editor they are not: nothing moves or plays there. */
  visible: boolean;
  leaving: boolean;
  onEntered: () => void;
  onLeaving: () => void;
  /** The editor could not be closed: it is back. */
  onStayed: () => void;
}

/** `editorId` = the open editor or null; `ready` = the pages may be shown at all (the intro is done). */
export function useEditorCover(editorId: string | null, ready: boolean): EditorCover {
  const [seen, setSeen] = useState(false);
  const [now, setNow] = useState<{ id: string | null; stage: EditorStage; opensOverApp: boolean }>({
    id: null,
    stage: 'closed',
    opensOverApp: false,
  });

  const shown = ready && editorId === null;
  if (shown && !seen) setSeen(true);
  else if (!ready && editorId === null && seen) setSeen(false);

  let current = now;
  if (now.id !== editorId) {
    // Another picture in an open editor replaces it in place, there is nothing to move in over.
    const opensOverApp = editorId !== null && now.id === null && seen;
    current = { id: editorId, stage: editorId === null ? 'closed' : opensOverApp ? 'entering' : 'open', opensOverApp };
    setNow(current);
  }

  const go = (stage: EditorStage) => setNow((prev) => (prev.id === null ? prev : { ...prev, stage }));
  const { stage } = current;
  return {
    opensOverApp: current.opensOverApp,
    mounted: shown || (ready && (seen || stage === 'leaving')),
    visible: stage !== 'open',
    leaving: stage === 'leaving',
    // A late answer of the way in must not cover the pages again on the way out.
    onEntered: () => setNow((prev) => (prev.stage === 'entering' ? { ...prev, stage: 'open' } : prev)),
    onLeaving: () => go('leaving'),
    onStayed: () => go('open'),
  };
}
