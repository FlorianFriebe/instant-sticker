import React from 'react';
import { MyStyleMenu } from './MyStyleMenu';
import { MyStylePage } from '../../MyStyle/MyStylePage';
import type { MyStyleState } from './useMyStyle';

interface MyStyleOverlaysProps {
  state: MyStyleState;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

/** The star's menu and the "Stil anpassen" page. */
export const MyStyleOverlays: React.FC<MyStyleOverlaysProps> = ({ state, recentColors, onRememberColor }) => (
  <>
    <MyStyleMenu
      visible={state.menuOpen}
      hasSaved={state.saved !== null}
      onApply={state.apply}
      onSave={state.saveCurrent}
      onOpenOverview={state.openOverview}
      onClose={state.closeMenu}
    />
    <MyStylePage
      visible={state.overviewOpen}
      initial={state.saved ?? state.fromSticker()}
      fromSticker={state.fromSticker}
      recentColors={recentColors}
      onRememberColor={onRememberColor}
      onSave={state.save}
      onClose={state.closeOverview}
    />
  </>
);
