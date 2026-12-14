/// <reference types="node" />
/**
 * Keeps the JS bridge and the Kotlin module in step: every method in
 * src/native/bridge/nativeModule.ts must exist as @ReactMethod in WaStickerModule.kt
 * with the same number of arguments (Kotlin's trailing Promise not counted), and the other way round.
 */
import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..', '..');
const kotlin = readFileSync(
  join(root, 'android/app/src/main/java/com/frieb/wasticker/bridge/WaStickerModule.kt'),
  'utf8'
);
const ts = readFileSync(join(root, 'src/native/bridge/nativeModule.ts'), 'utf8');

/** Counts top-level comma-separated entries in a parameter list. */
function countParams(list: string): number {
  let depth = 0;
  let count = list.trim() ? 1 : 0;
  for (const ch of list) {
    if ('(<{['.includes(ch)) depth++;
    else if (')>}]'.includes(ch)) depth--;
    else if (ch === ',' && depth === 0) count++;
  }
  // A trailing comma does not start a new parameter.
  if (/,\s*$/.test(list)) count--;
  return count;
}

/** Text between the parenthesis at `open` and its matching close. */
function paramList(text: string, open: number): string {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return text.slice(open + 1, i);
  }
  throw new Error('Unbalanced parentheses');
}

function kotlinMethods(): Map<string, number> {
  const out = new Map<string, number>();
  const re = /@ReactMethod\s+fun\s+(\w+)\s*\(/g;
  for (let m = re.exec(kotlin); m; m = re.exec(kotlin)) {
    const params = paramList(kotlin, m.index + m[0].length - 1);
    const n = countParams(params) - (/\bPromise\b/.test(params) ? 1 : 0);
    out.set(m[1]!, n);
  }
  // Required by NativeEventEmitter, not part of the typed bridge.
  out.delete('addListener');
  out.delete('removeListeners');
  return out;
}

function tsMethods(): Map<string, number> {
  const start = ts.indexOf('export interface NativeWaStickerModuleType {');
  const body = ts.slice(start, ts.indexOf('\n}', start));
  const out = new Map<string, number>();
  const re = /^ {2}(\w+)\s*\(/gm;
  for (let m = re.exec(body); m; m = re.exec(body)) {
    out.set(m[1]!, countParams(paramList(body, m.index + m[0].length - 1)));
  }
  return out;
}

describe('native bridge contract', () => {
  const k = kotlinMethods();
  const t = tsMethods();

  it('finds the methods on both sides', () => {
    expect(k.size).toBeGreaterThan(40);
    expect(t.size).toBeGreaterThan(40);
  });

  it('has the same method names in Kotlin and TypeScript', () => {
    expect([...t.keys()].sort()).toEqual([...k.keys()].sort());
  });

  it('passes the same number of arguments', () => {
    const mismatches = [...t].filter(([name, n]) => k.has(name) && k.get(name) !== n);
    expect(mismatches).toEqual([]);
  });

  it('answers every promise, even when the work throws', () => {
    // A bare `worker.execute { promise.resolve(...) }` leaves JS waiting forever when it throws
    // (e.g. OutOfMemoryError on a big video). Async work goes through runAsync/asyncCutout.
    const lines = kotlin.split('\n');
    const bare = lines
      .map((line, i) => ({ line, next: lines[i + 1] ?? '' }))
      .filter(({ line }) => /\.execute \{/.test(line))
      .filter(({ line, next }) => !/^\s*try \{/.test(next) && !line.includes('StickerExportCall.run'))
      .map(({ line }) => line.trim());
    expect(bare).toEqual([]);
  });

  it('protects export preflight and handles cancellation and storage errors separately', () => {
    const call = readFileSync(
      join(root, 'android/app/src/main/java/com/frieb/wasticker/bridge/StickerExportCall.kt'),
      'utf8'
    );
    expect(call).toMatch(/try \{\s*cancel\.check\(\)\s*if \(!hasRoom\(context\)\)/);
    expect(call).toMatch(/catch \(e: ExportCancelledException\) \{\s*promise\.reject\("EXPORT_CANCELLED"/);
    expect(call).toMatch(
      /catch \(e: Throwable\) \{\s*if \(StorageUsage\.isNoSpace\(e, context\.filesDir\.usableSpace\)\) \{\s*promise\.reject\("STORAGE_LOW", STORAGE_LOW_MESSAGE, e\)\s*\} else \{\s*promise\.reject\("CREATE_STICKER_ERR"/
    );
  });

  it('catches Throwable in the shared async helper', () => {
    const args = readFileSync(
      join(root, 'android/app/src/main/java/com/frieb/wasticker/bridge/BridgeArgs.kt'),
      'utf8'
    );
    expect(args).toMatch(/fun ExecutorService\.runAsync[\s\S]*catch \(e: Throwable\)/);
  });
});
