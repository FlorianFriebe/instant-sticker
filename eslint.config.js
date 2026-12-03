// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const sheetRules = require('./eslint/sheetRules');

// Design rules (docs/Design-Regeln.md) that the linter can check.
const designRules = {
  'no-restricted-syntax': [
    'error',
    {
      selector:
        "CallExpression[callee.object.name='StyleSheet'][callee.property.name='create'] Literal[value=/^(#[0-9a-fA-F]{3,8}|rgba?\\()/]",
      message: 'Keine Farbwerte in Styles: Token aus src/theme.ts bzw. useTheme().colors verwenden.',
    },
  ],
  'no-restricted-imports': [
    'error',
    {
      paths: [
        {
          name: 'expo-haptics',
          message: "Haptik nur über haptic('…') aus src/motion (respektiert den Schalter „Vibration“).",
        },
      ],
    },
  ],
};

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    files: ['src/**/*.{ts,tsx}', 'App.tsx'],
    ignores: ['src/motion/**', 'src/theme.ts'],
    rules: designRules,
  },
  {
    // "Test" for sheets: they never scroll, and every Modal is edge to edge.
    files: ['src/**/*.tsx', 'App.tsx'],
    plugins: { sheets: sheetRules },
    rules: {
      'sheets/modal-edge-to-edge': 'error',
      'sheets/sheet-no-scroll': 'error',
      'sheets/sheet-no-percent-inset': 'error',
    },
  },
]);
