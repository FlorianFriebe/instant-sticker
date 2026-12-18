// Jest setup for component tests: gesture handler, worklets and reanimated run without native code.
require('react-native-gesture-handler/jestSetup');
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
require('@shopify/flash-list/jestSetup');
// The viewer owns its player via the SDK hook; playback itself requires Android.
jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({ play: jest.fn(), pause: jest.fn(), seekTo: jest.fn(async () => {}) }),
  useAudioPlayerStatus: () => ({ playing: false }),
}));
