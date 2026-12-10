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
  /** Tablet: settings grouped in cards (`ToolCard`), every sub-tab at once. */
  cards: boolean;
  /** Tablet across: the narrower side panel (one column of cards). */
  across: boolean;
}

const ControlContext = createContext<ControlLayout>({
  size: Control,
  columns: 1,
  stacked: false,
  cards: false,
  across: false,
});

export function ControlSizeProvider({
  wide,
  columns = 1,
  stacked = false,
  cards = false,
  across = false,
  children,
}: {
  wide: boolean;
  columns?: 1 | 2;
  stacked?: boolean;
  cards?: boolean;
  across?: boolean;
  children: React.ReactNode;
}) {
  return (
    <ControlContext.Provider value={{ size: wide ? WideControl : Control, columns, stacked: stacked || cards, cards, across }}>
      {children}
    </ControlContext.Provider>
  );
}

/** True in the tablet side panel: show every sub-tab at once (see SectionTitle). */
export function useStackedTabs(): boolean {
  return useContext(ControlContext).stacked;
}

/** True in the tablet editor: settings stand in cards (see ToolCard). */
export function useToolCards(): boolean {
  return useContext(ControlContext).cards;
}

/** True in the side panel of the tablet editor (across): less width than upright. */
export function useSidePanel(): boolean {
  return useContext(ControlContext).across;
}

/** Current control sizes (`Control` or `WideControl`). */
export function useControl(): ControlSize {
  return useContext(ControlContext).size;
}

/** Columns for the rows of a tool tab. */
export function useControlColumns(): 1 | 2 {
  return useContext(ControlContext).columns;
}

/** Inside a tool card: rows stand in one column even when the sheet has two. */
export function OneColumn({ children }: { children: React.ReactNode }) {
  const layout = useContext(ControlContext);
  return <ControlContext.Provider value={{ ...layout, columns: 1 }}>{children}</ControlContext.Provider>;
}
