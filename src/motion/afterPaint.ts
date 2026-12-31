/** Runs something once a freshly mounted view is on screen, so its animation does not lose its first frames. */

/**
 * Mounting a full page takes longer than a frame. An animation started right away already runs meanwhile
 * and its first visible picture is somewhere in the middle. Two frames later the page is drawn.
 * Returns a function that calls it off.
 */
export function afterPaint(run: () => void): () => void {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(run);
  });
  return () => cancelAnimationFrame(frame);
}
