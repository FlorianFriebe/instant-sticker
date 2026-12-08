/** Chosen order of the pack list, kept in the app (default: last edited first). */
import { createAppChoice } from '../../app/appChoice';
import type { PackSort } from './packSort';

export const usePackSort = createAppChoice<PackSort>('packSort', ['recent', 'created', 'name'], 'recent');
