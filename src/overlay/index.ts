/**
 * Mouse Buddy Overlay — Public API.
 *
 * Provides a thin factory around the persistent PowerShell host.
 * Usage:
 *
 * ```ts
 * const overlay = await getOverlay();
 * await overlay.init();
 * overlay.show(100, 200, 240, 50);
 * overlay.moveTo(150, 250);
 * overlay.setText("  ● Improve Grammar");
 * overlay.hide();
 * await overlay.destroy();
 * ```
 */

import {
  startHost,
  showOverlay as psShow,
  hideOverlay as psHide,
  moveOverlay as psMove,
  updateOverlayText as psText,
  stopHost,
} from "./powershell.js";

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface OverlayAPI {
  /** Start the persistent host process. */
  init(): Promise<void>;
  /** Show overlay at (x, y) with given dimensions. */
  show(x: number, y: number, width?: number, height?: number): void;
  /** Hide overlay (host stays alive). */
  hide(): void;
  /** Reposition overlay (only when visible). */
  moveTo(x: number, y: number): void;
  /** Update label text. */
  setText(text: string): void;
  /** Shut down host process. */
  destroy(): void;
}

// ---------------------------------------------------------------------------
// Singleton
// ---------------------------------------------------------------------------

let overlayImpl: OverlayAPI | null = null;

function createImpl(): OverlayAPI {
  return {
    async init() {
      await startHost();
    },

    show(x, y, w = 240, h = 50) {
      psShow(x, y, w, h);
    },

    hide() {
      psHide();
    },

    moveTo(x, y) {
      psMove(x, y);
    },

    setText(text) {
      psText(text);
    },

    destroy() {
      stopHost();
    },
  };
}

/**
 * Get the overlay singleton.
 *
 * Creates a persistent PowerShell WinForms overlay on first call.
 * Works on any Windows machine with PowerShell 5+ (included in Windows 10/11).
 */
export async function getOverlay(): Promise<OverlayAPI> {
  if (!overlayImpl) {
    overlayImpl = createImpl();
  }
  return overlayImpl;
}
