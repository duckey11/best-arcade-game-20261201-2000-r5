// Keyboard + pointer input. Lane changes only; the moth always flies.

export type InputEvent =
  | { type: 'lane'; lane: number }
  | { type: 'up' }
  | { type: 'down' }
  | { type: 'start' }
  | { type: 'restart' }
  | { type: 'pause' };

export function bindInput(
  canvas: HTMLCanvasElement,
  onEvent: (e: InputEvent) => void,
): () => void {
  const onKey = (ev: KeyboardEvent): void => {
    const k = ev.key;
    if (k === 'w' || k === 'W' || k === 'ArrowUp') {
      ev.preventDefault();
      onEvent({ type: 'up' });
    } else if (k === 's' || k === 'S' || k === 'ArrowDown') {
      ev.preventDefault();
      onEvent({ type: 'down' });
    } else if (k === 'Enter' || k === ' ') {
      ev.preventDefault();
      onEvent({ type: 'start' });
    } else if (k === 'r' || k === 'R') {
      onEvent({ type: 'restart' });
    } else if (k === 'p' || k === 'P') {
      onEvent({ type: 'pause' });
    }
  };

  const onPointer = (ev: PointerEvent): void => {
    const rect = canvas.getBoundingClientRect();
    const y = ((ev.clientY - rect.top) / rect.height) * 800;
    const lane = y < 800 / 3 ? 0 : y < (800 * 2) / 3 ? 1 : 2;
    onEvent({ type: 'lane', lane });
    onEvent({ type: 'start' });
  };

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);
  return () => {
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('pointerdown', onPointer);
  };
}
