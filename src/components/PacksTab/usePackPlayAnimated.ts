/** Play or pause animated stickers inside open packs, remembered in the app (starts playing). */
import { createAppChoice } from '../../app/appChoice';

export const usePackPlayAnimated = createAppChoice<'on' | 'off'>('packPlayAnimated', ['on', 'off'], 'on');
