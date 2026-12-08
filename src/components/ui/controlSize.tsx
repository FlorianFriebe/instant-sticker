/**
 * Size of the editor controls: `Control` on phones, the bigger `WideControl` on tablets.
 * The editor sets it once (ControlSizeProvider); EditorButton, ToolRow, ScrubRuler and ColorPanel read it.
 * With `columns={2}` (tablet upright) the rows of a tool tab stand in two columns; with `stacked`
 * (tablet across, side panel) tabs show all their sub-tabs below each other under plain headings.
 */
import React, { createContext, useContext } from 'react';
import { Control, WideControl } from '../../theme';

type ControlSize = { [K in keyof typeof Control]: number };

interface ControlLayout {
  size: ControlSize;
  /** Columns the `ToolRows` of a tab are laid out in. */
  columns: 1 | 2;
  /** Sub-tabs below each other instead of a tab switch. */
  stacked: boolean;
}

const ControlContext = createContext<ControlLayout>({ size: Control, columns: 1, stacked: false });

export function ControlSizeProvider({
  wide,
  columns = 1,
  stacked = false,
  children,
}: {
  wide: boolean;
  columns?: 1 | 2;
  stacked?: boolean;
  children: React.ReactNode;
}) {
  return (
    <ControlContext.Provider value={{ size: wide ? WideControl : Control, columns, stacked }}>
      {children}
    </ControlContext.Provider>
  );
}

/** True in the tablet side panel: show every sub-tab at once (see SectionTitle). */
export function useStackedTabs(): boolean {
  return useContext(ControlContext).stacked;
}

/** Current control sizes (`Control` or `WideControl`). */
export function useControl(): ControlSize {
  return useContext(ControlContext).size;
}

/** Columns for the rows of a tool tab. */
export function useControlColumns(): 1 | 2 {
  return useContext(ControlContext).columns;
}
