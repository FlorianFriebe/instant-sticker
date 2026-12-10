/** List or grid in "Packs", kept in the app (default: grid on tablets, list on phones). */
import { createAppChoice } from '../../app/appChoice';
import type { PackLayoutChoice } from './packFilter';

export const usePackLayout = createAppChoice<PackLayoutChoice>('packLayout', ['auto', 'list', 'grid'], 'auto');
