/** Undo/redo stack of drawing ops. */
export class History {
  #done = [];
  #undone = [];

  get canUndo() {
    return this.#done.length > 0;
  }

  get canRedo() {
    return this.#undone.length > 0;
  }

  /** Record a new op. Any redoable ops are discarded. */
  push(op) {
    this.#done.push(op);
    this.#undone.length = 0;
  }

  undo() {
    if (!this.canUndo) return false;
    this.#undone.push(this.#done.pop());
    return true;
  }

  redo() {
    if (!this.canRedo) return false;
    this.#done.push(this.#undone.pop());
    return true;
  }

  /** Ops that still affect the picture: everything after the last clear. */
  visibleOps() {
    const lastClear = this.#done.findLastIndex((op) => op.type === 'clear');
    return this.#done.slice(lastClear + 1);
  }

  get isBlank() {
    return this.visibleOps().length === 0;
  }
}
