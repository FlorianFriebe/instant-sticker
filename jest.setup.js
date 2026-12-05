// Jest setup for component tests: gesture handler, worklets and reanimated run without native code.
require('react-native-gesture-handler/jestSetup');
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
require('@shopify/flash-list/jestSetup');
