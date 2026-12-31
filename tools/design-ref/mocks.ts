/** fake native modules so the real UI renders in a browser. */
import { NativeModules } from 'react-native';
import SUBJECTS from './subjects.json';

const q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const M = '/mock/';
const now = Date.now();
const sticker = (i: number, emojis = ['😂']) => ({
  fileName: `s${i}.webp`, fileUri: `${M}st${i % 24}.png`, stillUri: `${M}st${i % 24}.png`,
  emojis, isPlaceholder: false, sizeBytes: 40000, createdAt: now - i * 3600e3,
});
const pack = (id: string, name: string, n: number, off: number, animated = false, added = true, synced = true) => ({
  identifier: id, name, animated, imageDataVersion: synced ? '1' : '2', addedToWhatsApp: added,
  realStickerCount: n, totalStickerCount: Math.max(n, 3), trayUri: `${M}st${off % 24}.png`,
  stickers: Array.from({ length: n }, (_, k) => sticker(off + k)),
});
let recordingSince = 0;
const packsEmpty = q.get('empty') === '1';
const PACKS = packsEmpty ? [] : [
  pack('p1', 'Lieblinge', 18, 0, false, true),
  pack('p2', 'Arbeit 😅', 30, 3, false, true),
  pack('p3', 'Memes', 7, 9, true, false),
  pack('p4', 'Familie', 4, 14, false, true),
  pack('p5', 'Reaktionen', 12, 5, true, true),
];
// ?gifs=1: the first animated pack is full and its follow-up pack already exists (save flow, wrong pack suggestion).
if (q.get('gifs') === '1' && !packsEmpty) PACKS.splice(2, 0, pack('g1', 'GIFs', 30, 6, true), pack('g2', 'GIFs 2', 6, 11, true, true, false));
// ?states=1: every WhatsApp state of a pack: current, new stickers missing, deleted ones still there, one sticker, empty.
const states = q.get('states') === '1';
if (states) PACKS.splice(2, 0, pack('w1', 'Ganz neu', 0, 0, false, false), pack('w2', 'Nur einer', 1, 7, false, false));
if (q.get('odd') === '1') PACKS.pop();
const gallery = Array.from({ length: 30 }, (_, i) => ({
  id: `g${i}`, uri: i % 7 === 3 ? `${M}v.mp4` : `${M}g${i}.jpg`, kind: i % 7 === 3 ? 'video' : i % 9 === 5 ? 'gif' : 'static',
  width: 540, height: 1100, durationMs: i % 7 === 3 ? 8000 : i % 9 === 5 ? 2400 : 0,
  dateAddedSec: Math.floor(now / 1000) - i * 40000, isFavorite: i % 5 === 0,
  mimeType: 'image/jpeg', displayName: `Screenshot_${i}.jpg`,
}));
const values: Record<string, string | null> = { 'whatsNew.seenId': '9999' };
if (states) {
  const files = (id: string) => PACKS.find((p) => p.identifier === id)!.stickers.map((s) => s.fileName);
  values.waSynced = JSON.stringify({ p1: files('p1').slice(3), p2: files('p2'), p4: [...files('p4'), 'weg.webp'] });
}
const P = <T,>(v: T) => Promise.resolve(v);
// ?photo=duo|coffee: the first gallery picture is a real photo that "Freistellen" can cut out (cut-out PNG beside it).
const photo = q.get('photo');
const PHOTO = photo ? { uri: `${M}${photo}.jpg`, width: 1000, height: photo === 'coffee' ? 667 : 1000 } : null;
if (PHOTO) Object.assign(gallery[0]!, PHOTO);
const media = (i = 0) => ({ uri: `${M}g${i}.jpg`, kind: 'static', width: 540, height: 1100, durationMs: 0, mimeType: 'image/jpeg', ...(i === 0 ? PHOTO : null) });
const later = <T,>(v: T, ms: number) => new Promise<T>((r) => setTimeout(() => r(v), ms));
const picture = (uri: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = uri; });
/** Kept subjects and strokes as one cut-out, like CutoutRefiner does it (without smoothing). */
async function refineInBrowser(o: any) {
  const src = await picture(o.sourceUri);
  const c = document.createElement('canvas'); c.width = src.naturalWidth; c.height = src.naturalHeight;
  const g = c.getContext('2d')!;
  for (const l of o.layers) g.drawImage(await picture(l.cutoutUri), l.x * c.width, l.y * c.height, l.width * c.width, l.height * c.height);
  const keep = g.createPattern(src, 'no-repeat')!;
  for (const s of o.strokes) {
    g.beginPath();
    for (let i = 0; i + 1 < s.points.length; i += 2) g.lineTo(s.points[i] * c.width, s.points[i + 1] * c.height);
    g.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
    g.fillStyle = g.strokeStyle = keep; g.lineCap = g.lineJoin = 'round'; g.lineWidth = s.radius * 2 * Math.max(c.width, c.height);
    if (s.mode && s.mode !== 'line') g.fill(); else g.stroke();
  }
  return later({ cutoutUri: c.toDataURL('image/png') }, Number(q.get('refine') ?? 50));
}

const impl: Record<string, (...a: any[]) => any> = {
  getInitialSharedMedia: () => P(null), clearSharedMedia: () => P(true), takeSharedMediaError: () => P(null),
  getLatestGalleryMedia: () => P(media(0)),
  getGalleryMediaPage: (_f: string, _s: boolean, limit: number, offset: number) =>
    P({ items: q.get('nogallery') === '1' ? [] : gallery.slice(offset, offset + limit), hasMore: false }),
  getGalleryThumbnails: (uris: string[]) => P(uris.map((u) => (u.endsWith('.mp4') ? `${M}g3.jpg` : u))),
  // ?areas=1: a second moving area, as in a recording of comments (#462).
  detectSmartCrop: () => P(q.get('areas') === '1'
    ? { x: 0.08, y: 0.55, width: 0.6, height: 0.3, detectedTikTokSheet: false, others: [{ x: 0.08, y: 0.08, width: 0.84, height: 0.38 }] }
    : { x: 0.08, y: 0.3, width: 0.84, height: 0.41, detectedTikTokSheet: false }),
  detectCropAtPoint: () => P(null), detectLoop: () => P(q.get('loop') === '1' ? { startMs: 600, endMs: 2600 } : null),
  ...(PHOTO ? {
    detectSmartCrop: () => P({ x: 0, y: 0, width: 1, height: 1, detectedTikTokSheet: false }),
    segmentSubject: () => q.get('nosubject') === '1'
      ? later(null, 900).then(() => { throw Object.assign(new Error('Kein Motiv erkannt.'), { code: 'CUTOUT_EMPTY' }); })
      : later({ cutoutUri: `${M}${photo}_cut.png`, width: PHOTO.width, height: PHOTO.height, subjectX: 0, subjectY: 0.2, subjectWidth: 0.95, subjectHeight: 0.8, subjects: SUBJECTS[photo as 'duo' | 'coffee'] }, Number(q.get('segment') ?? 900)),
    refineCutout: refineInBrowser,
    extractStillFrame: () => P({ ...PHOTO, kind: 'static', durationMs: 0, mimeType: 'image/jpeg' }),
  } : null),
  getCropLoupeFrame: () => P(`${M}g3.jpg`),
  getCapturedInbox: () => P(q.get('inbox') === '1' ? [media(1), media(2), media(4)] : []),
  removeCapturedItem: () => P(true), keepCapturedItem: (uri: string) => P(uri), clearCapturedInbox: () => P(true),
  getOverlaySettings: () => P({ autoOpenEnabled: true }), updateOverlaySettings: () => P(true),
  getAppearanceMode: () => P(q.get('theme') ?? 'light'), setAppearanceMode: () => P(true),
  saveEditorDraft: () => P(undefined), loadEditorDraft: () => P(null),
  getManufacturer: () => P("Samsung"),
  getPlacedWidgets: () => P([
    { id: 1, name: "Neuer Sticker", color: "#22406B", colorName: "Nachtblau" },
    { id: 2, name: "Zuletzt gemacht", color: "#F2559A", colorName: "Pink" },
    { id: 3, name: "Sticker-Statistik", color: "#FF6117", colorName: "Wie die App" },
  ]),
  openWidgetSettings: () => P(true),
  // Newer than any release, or the update dialog blocks every flow.
  getAppVersion: () => P({ name: q.get('update') === '1' ? '0.9.0' : '99.0.0', code: 999, fromStore: false }),
  getScreenshotApps: () => P(['WhatsApp', 'Instagram', 'TikTok']),
  getLaunchableApps: () => P([{ label: 'WhatsApp', packageName: 'com.whatsapp', iconUri: null }]),
  getStorageUsage: () => P({ packsBytes: 48e6, cacheBytes: 12e6 }), clearCache: () => P(0),
  isOnboardingDone: () => P(q.get('onboarding') !== '1'), setOnboardingDone: () => P(true),
  getAppValue: (k: string) => P(values[k] ?? (k === 'colorWay' ? q.get('farbe') : null)), setAppValue: (k: string, v: string | null) => { values[k] = v; return P(true); },
  isHapticsEnabled: () => P(true), setHapticsEnabled: () => P(true), haptic: () => undefined, setBackGestureGuard: () => undefined,
  getPacks: () => P(PACKS), getTrash: () => P(q.get('trash') === '1' ? [0, 1, 2].map((i) => ({ id: `t${i}`, kind: 'sticker', packId: 'p3', packName: 'Memes', animated: true, daysLeft: 30 - i, stickerCount: 1, previewUri: `${M}st${i}.png`, deletedAt: now - i * 864e5 })) : []),
  deleteSticker: () => P(PACKS),
  isWatcherRunning: () => P(q.get('magnet') !== '0'), setWatcherRunning: (v: boolean) => P(v),
  isQuickTileAdded: () => P(false), isWhatsAppInstalled: () => P(true),
  getShareTargets: () => P(['whatsapp', 'telegram']), consumePendingTab: () => P(null), getIncomingPack: () => P(null),
  inspectMedia: (u: string) => P(u.endsWith('.mp4') ? { uri: u, kind: 'video', width: 540, height: 1100, durationMs: 8000, mimeType: 'video/mp4' } : media(0)), pickMedia: () => P(media(3)), createTextCanvas: () => P(media(0)),
  findDuplicateStickers: () => P([['p1/s3.webp', 'p2/s3.webp'], ['p1/s5.webp', 'p5/s5.webp', 'p2/s5.webp'], ['p1/s14.webp', 'p4/s14.webp']]),
  // Sticker sounds (#343-#347): videos have a sound of their own (?nosound=1: none).
  getSoundInfo: (u: string, n: number) => P({
    hasSound: q.get('nosound') !== '1' && !/\.(png|jpe?g|webp)$/i.test(u),
    durationMs: 8000,
    peaks: Array.from({ length: n }, (_, i) => 0.25 + 0.7 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.37))),
  }),
  buildStickerSound: () => P({ uri: `${M}sound.opus`, extension: 'opus', durationMs: 4000, sizeBytes: 16000 }),
  setStickerSound: () => P(true),
  pickAudioFile: () => P(null),
  playSoundPreview: () => P(true),
  followSoundPreview: () => P(true),
  stopSoundPreview: () => P(true),
  requestMicPermission: () => P(true), startSoundRecording: () => { recordingSince = Date.now(); return P(true); }, cancelSoundRecording: () => P(true),
  getRecordingLevel: () => P({ level: 0.4 + 0.5 * Math.random(), elapsedMs: Date.now() - recordingSince }), stopSoundRecording: () => P(`${M}rec.m4a`),
  getFrameStrip: (_u: string, _k: string, a: number, b: number) => P(Array.from({ length: 24 }, (_, k) => ({ atMs: a + ((b - a) * k) / 24, uri: `${M}g${[3, 10, 17, 24][Math.floor(k / 6)]}.jpg` }))),
  getTimelineThumbnails: (_u: string, _k: string, n: number) => P(Array.from({ length: n }, (_, k) => `${M}g${[3, 10, 17, 24][Math.floor((k * 4) / n)]}.jpg`)),
  renderStickerPreview: () => P({ frames: [`${M}st0.png`], frameDurationMs: 100 }), prepareSticker: () => P(true),
  createAndAddSticker: (o: { targetPackIdentifier?: string }) => new Promise((r) => {
    const target = PACKS.find((p) => p.identifier === o?.targetPackIdentifier) ?? { identifier: 'p1', name: 'Lieblinge', animated: false };
    setTimeout(() => r({ packIdentifier: target.identifier, packName: target.name, animated: target.animated, stickerFileName: 'stickers' in target ? target.stickers[target.stickers.length - 1]!.fileName : 's0.webp', stickerUri: `${M}st0.png`, sizeBytes: 40000, frameCount: 1, needsWhatsAppActivation: false, whatsAppPromptLaunched: false }), Number(q.get('slow') || 300));
  }),
  activatePackInWhatsApp: () => P(true),
  layoutMemeText: (o: { text?: string }) => P({ fontRatio: 0.13, lines: String(o.text ?? '').split('\n') }),
  // #316: two light corners found at the top; no filled picture in the browser.
  previewCornerFill: () => P({ uri: '', sourceUri: null, colors: [], foundCorners: 3, foundSides: false, edgeColor: '#D9CBB8' }),
  sampleColor: () => P('#FF6117'), requestMediaPermissions: () => P(true), getMediaAccess: () => P(q.get('access') ?? 'full'), requestAllMedia: () => P('full'),
};
const proxy = new Proxy(impl, {
  get: (t, k: string) => t[k] ?? ((..._a: unknown[]) => P(null)),
});
NativeModules.WaStickerModule = proxy;
NativeModules.DriveSyncModule = { status: () => P({ enabled: q.get('drive') === '1', account: q.get('drive') === '1' ? 'flori@example.com' : null, lastSync: now - 3600e3, wifiOnly: true }), connect: () => P(null), disconnect: () => P(null), syncNow: () => P(null), setWifiOnly: () => P(null) };
NativeModules.CrashLogModule = { recordJsError: () => P(true), getStatus: () => P({ count: 0, unseen: false }), markSeen: () => P(true), clear: () => P(true), share: () => P(true) };
NativeModules.PackBackupModule = new Proxy({}, { get: () => () => P(null) });
(globalThis as any).__mockValues = values;
