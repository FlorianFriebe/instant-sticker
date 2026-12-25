/**
 * The JS bridge on a fake native module: every WaStickerBridge method reaches the Kotlin method
 * of the same name, and without the native module (tests, web) the safe ones fall back instead of throwing.
 */
import { describe, expect, it, jest } from '@jest/globals';

type AnyFn = (...args: unknown[]) => unknown;
type Bridge = Record<string, unknown>;

/** Loads the bridge with `fake` as NativeModules.WaStickerModule (or none). */
function loadBridge(fake: Record<string, AnyFn> | undefined): Bridge {
  let bridge: Bridge = {};
  jest.isolateModules(() => {
    const rn = jest.requireActual<typeof import('react-native')>('react-native');
    jest.doMock('react-native', () => {
      Object.defineProperty(rn.NativeModules, 'WaStickerModule', { value: fake, configurable: true });
      return rn;
    });
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- must load inside isolateModules
    bridge = (require('../native/waSticker') as { WaStickerBridge: Bridge }).WaStickerBridge;
  });
  return bridge;
}

/** A native module where each method records its call and resolves `result(name)`. */
function fakeModule(result: (name: string) => unknown) {
  const calls: string[] = [];
  const fake = new Proxy({} as Record<string, AnyFn>, {
    get: (_t, name: string) => {
      if (name === 'addListener' || name === 'removeListeners') return () => {};
      return (..._args: unknown[]) => {
        calls.push(name);
        return Promise.resolve(result(name));
      };
    },
    has: () => true,
  });
  return { fake, calls };
}

/** Arguments that satisfy every wrapper: strings, numbers, objects and arrays where needed. */
const ARGS: unknown[] = ['a', 'b', 'c', 1, {}];

async function callAll(bridge: Bridge) {
  const outcomes: Record<string, 'ok' | 'threw'> = {};
  for (const [name, value] of Object.entries(bridge)) {
    if (typeof value !== 'function') continue;
    try {
      await (value as AnyFn)(...ARGS);
      outcomes[name] = 'ok';
    } catch {
      outcomes[name] = 'threw';
    }
  }
  return outcomes;
}

/** Wrappers around a method with another name. */
const OTHER_NAME = ['findSubjects'];

/** Wrappers that build their native options from a full style object; dummy args cannot fill them. */
const NEEDS_FULL_OPTIONS = ['createAndAddSticker', 'layoutMemeText', 'prepareSticker', 'refineCutout', 'renderStickerPreview'];

describe('WaStickerBridge on a native module', () => {
  it('forwards every other wrapper to the native method of the same name', async () => {
    const { fake, calls } = fakeModule(() => null);
    const bridge = loadBridge(fake);
    expect(bridge.isAvailable).toBe(true);
    const outcomes = await callAll(bridge);
    const names = Object.keys(outcomes).filter((n) => !NEEDS_FULL_OPTIONS.includes(n) && !OTHER_NAME.includes(n));
    expect(names.length).toBeGreaterThan(50);
    expect(names.filter((n) => !calls.includes(n))).toEqual([]);
  });

  it('copes with empty native results', async () => {
    const { fake } = fakeModule(() => null);
    const outcomes = await callAll(loadBridge(fake));
    const threw = Object.keys(outcomes).filter((n) => outcomes[n] === 'threw' && !NEEDS_FULL_OPTIONS.includes(n));
    expect(threw).toEqual([]);
  });
});

describe('WaStickerBridge without a native module', () => {
  it('says it is not available', () => {
    expect(loadBridge(undefined).isAvailable).toBe(false);
  });

  it('returns empty data for the read-only calls', async () => {
    const bridge = loadBridge(undefined) as { getPacks: () => Promise<unknown[]> };
    await expect(bridge.getPacks()).resolves.toEqual([]);
  });

  it('rejects calls that change data, with a readable message', async () => {
    const bridge = loadBridge(undefined) as { createPack: (n: string, a: boolean) => Promise<unknown> };
    await expect(bridge.createPack('Katzen', false)).rejects.toThrow(/Android|nicht geladen/);
  });
});
