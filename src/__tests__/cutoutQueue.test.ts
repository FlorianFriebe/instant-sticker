import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { createCutoutQueue, type CutoutJob, type CutoutPicture } from '../components/EditorScreen/cutout/cutoutQueue';
import type { CutoutRecipe } from '../types';

const recipe = (smooth: number): CutoutRecipe => ({ sourceUri: 'file://photo.jpg', layers: [], strokes: [], smooth });
const job = (n: number, ready: string | null = null): CutoutJob => ({ key: `k${n}`, recipe: recipe(n), strokes: [n], ready });

function setup() {
  const calls: { smooth: number; full: boolean; ok: (uri: string) => void; fail: (e: Error) => void }[] = [];
  const pictures: CutoutPicture[] = [];
  const errors: string[] = [];
  const queue = createCutoutQueue({
    make: (r, full) => new Promise<string>((ok, fail) => calls.push({ smooth: r.smooth, full, ok, fail })),
    onPicture: (p) => pictures.push(p),
    onError: (key) => errors.push(key),
    idleMs: 500,
  });
  return { calls, pictures, errors, queue };
}
const settle = () => jest.advanceTimersByTimeAsync(0);

describe('createCutoutQueue', () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  it('shows a quick picture first and makes the full one after a pause', async () => {
    const { calls, pictures, queue } = setup();
    queue.want(job(1));
    calls[0]!.ok('quick');
    await settle();
    expect(pictures).toEqual([{ key: 'k1', uri: 'quick', strokes: [1], full: false }]);
    expect(calls).toHaveLength(1);
    await jest.advanceTimersByTimeAsync(500);
    expect(calls[1]).toMatchObject({ smooth: 1, full: true });
    calls[1]!.ok('full');
    await settle();
    expect(pictures[1]).toMatchObject({ uri: 'full', full: true });
  });

  it('runs one at a time and only the newest wish afterwards', async () => {
    const { calls, pictures, queue } = setup();
    queue.want(job(1));
    queue.want(job(2));
    queue.want(job(3));
    expect(calls).toHaveLength(1);
    calls[0]!.ok('old');
    await settle();
    expect(calls.map((c) => c.smooth)).toEqual([1, 3]);
    calls[1]!.ok('new');
    await settle();
    expect(pictures.map((p) => p.uri)).toEqual(['new']);
  });

  it('makes the full picture at once when the user is done', async () => {
    const { calls, pictures, queue } = setup();
    queue.want(job(1));
    queue.finish();
    calls[0]!.ok('quick');
    await settle();
    expect(calls[1]).toMatchObject({ full: true });
    calls[1]!.ok('full');
    await settle();
    expect(pictures.map((p) => p.uri)).toEqual(['full']);
  });

  it('uses a finished picture without computing', async () => {
    const { calls, pictures, queue } = setup();
    queue.want(job(1, 'found'));
    await settle();
    queue.finish();
    await jest.advanceTimersByTimeAsync(1000);
    expect(calls).toHaveLength(0);
    expect(pictures).toEqual([{ key: 'k1', uri: 'found', strokes: [1], full: true }]);
  });

  it('throws a picture away after a fresh start', async () => {
    const { calls, pictures, queue } = setup();
    queue.want(job(1));
    queue.stop();
    calls[0]!.ok('late');
    await jest.advanceTimersByTimeAsync(1000);
    expect(pictures).toEqual([]);
    expect(calls).toHaveLength(1);
  });

  it('reports only the failure of the current wish and goes on', async () => {
    const { calls, errors, pictures, queue } = setup();
    queue.want(job(1));
    queue.want(job(2));
    calls[0]!.fail(new Error('x'));
    await settle();
    expect(errors).toEqual([]);
    calls[1]!.fail(new Error('y'));
    await settle();
    expect(errors).toEqual(['k2']);
    queue.want(job(3));
    calls[2]!.ok('fine');
    await settle();
    expect(pictures.map((p) => p.uri)).toEqual(['fine']);
  });
});
