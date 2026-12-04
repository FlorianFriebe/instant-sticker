/**
 * Stack of open layers (sheet, selection mode, editor, pack detail …) for the
 * Android back button / gesture. The layer opened last is closed first.
 * Pure (no React Native), so the order rules stay easy to test.
 */
export interface BackLayer {
  id: number;
  /** Higher closes first (screen < mode inside it); same level: newest first. */
  level: number;
  /** Returns true when it handled the back press. */
  onBack: () => boolean;
}

export class BackStack {
  private layers: BackLayer[] = [];
  private nextId = 1;

  /** Adds a layer on top and returns a function that removes it again. */
  push(onBack: () => boolean, level = 0): () => void {
    const layer = { id: this.nextId++, level, onBack };
    this.layers.push(layer);
    // Stable sort keeps the opening order within one level.
    this.layers.sort((a, b) => a.level - b.level);
    return () => {
      this.layers = this.layers.filter((l) => l.id !== layer.id);
    };
  }

  /** Lets the top layers handle back, newest first; false = nothing open. */
  handleBack(): boolean {
    for (let i = this.layers.length - 1; i >= 0; i--) {
      if (this.layers[i]!.onBack()) return true;
    }
    return false;
  }

  get size(): number {
    return this.layers.length;
  }
}
