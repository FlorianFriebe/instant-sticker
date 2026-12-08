/** Styles that keep page content, button rows and dialogs centred and narrow on wide screens. */
import type { ViewStyle } from 'react-native';
import { ContentLayout } from '../../theme';

/** A page column (settings, success, onboarding): full width on phones, centred at most 640 dp on tablets. */
export const contentColumn: ViewStyle = { width: '100%', maxWidth: ContentLayout.maxWidth, alignSelf: 'center' };

/** Big buttons or a row of them: centred, at most 400 dp wide. */
export const buttonsColumn: ViewStyle = { width: '100%', maxWidth: ContentLayout.buttonsMaxWidth, alignSelf: 'center' };
