/**
 * Typed bridge to the Kotlin module `WaStickerModule`. Components call only this, never NativeModules.
 * The methods live in src/native/bridge/ by topic (media, packs, settings).
 */
import { mediaBridge } from './bridge/mediaBridge';
import { NativeWaSticker } from './bridge/nativeModule';
import { packsBridge } from './bridge/packsBridge';
import { settingsBridge } from './bridge/settingsBridge';

export { waStickerEmitter } from './bridge/nativeModule';

export const WaStickerBridge = {
  isAvailable: Boolean(NativeWaSticker),
  ...mediaBridge,
  ...packsBridge,
  ...settingsBridge,
};
