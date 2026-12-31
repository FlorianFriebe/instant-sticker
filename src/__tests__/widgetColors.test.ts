/// <reference types="node" />
/** The home-screen widgets (Kotlin) offer the app's colours with the same ids and values. */
import { expect, it } from '@jest/globals';
import { readFileSync } from 'fs';
import { join } from 'path';
import { COLOR_WAYS } from '../theme';

const kotlin = readFileSync(
  join(__dirname, '..', '..', 'android/app/src/main/java/com/frieb/wasticker/widgets/WidgetPrefs.kt'),
  'utf8'
);

it.each(COLOR_WAYS.map((way) => [way.name, way] as const))('widgets know %s', (_, way) => {
  expect(kotlin).toContain(`("${way.id}", "${way.name}", "${way.base}")`);
});
