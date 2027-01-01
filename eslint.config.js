// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const sheetRules = require('./eslint/sheetRules');
const iconRules = require('./eslint/iconRules');
const motionRules = require('./eslint/motionRules');

const noColorLiterals = {
  selector:
    "CallExpression[callee.object.name='StyleSheet'][callee.property.name='create'] Literal[value=/^(#[0-9a-fA-F]{3,8}|rgba?\\()/]",
  message: 'Keine Farbwerte in Styles: Token aus src/theme.ts bzw. useTheme().colors verwenden.',
};

const noMagicSpacing = {
  selector:
    "CallExpression[callee.object.name='StyleSheet'][callee.property.name='create'] Property[key.name=/^(padding|margin|gap|rowGap|columnGap|borderRadius|border(Top|Bottom)(Left|Right)Radius|fontSize|lineHeight)/] > Literal[value>1]",
  message:
    'Keine festen Zahlen für Abstand, Radius oder Schrift: Space, Radii bzw. FontSize aus src/theme.ts verwenden (lineHeight als FontSize.x * Faktor).',
};

// Drawings and gesture handles whose sizes come from their own geometry, not from the token grid.
const geometryFiles = [
  'src/components/Onboarding/*Art.tsx',
  'src/components/Onboarding/PhoneShot.tsx',
  'src/components/CropCanvas/CropHandles.tsx',
];

// Design rules (docs/Design-Regeln.md) that the linter can check.
const designRules = {
  'no-restricted-syntax': ['error', noColorLiterals, noMagicSpacing],
  // Files stay small enough to read in one go (AGENTS.md: about 300 lines).
  'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
  'no-restricted-imports': [
    'error',
    {
      paths: [
        {
          name: 'expo-haptics',
          message: "Haptik nur über haptic('…') aus src/motion (respektiert den Schalter „Vibration“).",
        },
        {
          name: 'react-native',
          importNames: ['Text', 'TextInput'],
          message: 'Text und TextInput aus src/components/ui/Text importieren (Schriftgröße mit Obergrenze MAX_FONT_SCALE).',
        },
        {
          name: 'react-native',
          importNames: ['Switch'],
          message: 'An/Aus ist immer die Pille SettingsSwitch (src/components/Settings/SettingsSection), kein kleiner Android-Schalter.',
        },
        {
          name: 'react-native',
          importNames: ['Alert'],
          message: "Keine grauen System-Fenster: showDialog / showInfo / showError aus src/components/ui/appDialog (Dialog im App-Design).",
        },
        {
          name: 'phosphor-react-native',
          allowTypeImports: true,
          message: 'Icons aus src/icons.ts importieren (einzeln geladen; der Sammelimport bringt alle 1.500 Icons ins Bundle).',
        },
      ],
    },
  ],
};

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'tools/design-ref/**'],
  },
  {
    files: ['src/**/*.{ts,tsx}', 'App.tsx'],
    ignores: ['src/motion/**', 'src/theme.ts', 'src/tokens/**'],
    rules: designRules,
  },
  {
    files: geometryFiles,
    rules: { 'no-restricted-syntax': ['error', noColorLiterals] },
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
  {
    // Motion: one press, modals only on the app curve, no own springs (docs/Design-Regeln.md, "2 · Bewegung").
    files: ['src/**/*.{ts,tsx}', 'App.tsx'],
    ignores: ['src/motion/**'],
    plugins: { motion: motionRules },
    rules: {
      'motion/press-scale': 'error',
      'motion/no-native-modal-animation': 'error',
      'motion/no-own-spring': 'error',
    },
  },
  {
    // Icons: one line weight or solid (docs/Design-Regeln.md, "Icons: eine Linie").
    files: ['src/**/*.{ts,tsx}', 'App.tsx'],
    plugins: { icons: iconRules },
    rules: { 'icons/icon-weight': 'error' },
  },
]);
