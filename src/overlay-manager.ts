import { getOverlay, OverlayAPI } from "./overlay/index";
import { GrammarPipeline } from "./grammar-pipeline";
import { SystemTray } from "./tray";
import { AuthClient } from "./auth.js";
import { SelectionEvent } from "./types";

const OVERLAY_W = 240;
const OVERLAY_H = 50;

export class OverlayManager {
  private overlay: OverlayAPI | null = null;
  private pipeline: GrammarPipeline;
  private tray: SystemTray;
  private authClient: AuthClient;
  private overlayVisible = false;
  private busy = false;
  private lastEvent: SelectionEvent | null = null;

  constructor(tray: SystemTray, authClient: AuthClient) {
    this.tray = tray;
    this.authClient = authClient;
    this.pipeline = new GrammarPipeline(authClient);
  }

  async init(): Promise<void> {
    this.overlay = await getOverlay();
    await this.overlay.init();
    console.log("[OverlayManager] Persistent overlay host started");
  }

  // -----------------------------------------------------------------------
  // Tracker event handlers
  // -----------------------------------------------------------------------

  /** Called from SelectionTracker on text selection. */
  async onTextSelected(event: SelectionEvent): Promise<void> {
    if (this.busy) {
      console.log("[OverlayManager] Busy, skipping");
      return;
    }
    this.lastEvent = event;

    // Respect feature toggle
    if (!this.authClient.getEnabled()) return;

    this.overlayVisible = true;
    this.overlay?.show(event.x + 15, event.y + 20, OVERLAY_W, OVERLAY_H);
  }

  /** Called from SelectionTracker on Enter key. */
  async onEnterPressed(): Promise<void> {
    if (!this.overlayVisible || !this.lastEvent || this.busy) return;
    this.busy = true;
    this.overlayVisible = false;
    this.overlay?.hide();
    this.overlay?.setText("  \u25cf Processing...");

    const result = await this.pipeline.process(this.lastEvent.text);
    if (result.success) {
      this.tray.setState("ready");
    } else {
      this.tray.setState("error");
    }
    this.overlay?.setText("  \u25cf Improve Grammar");
    this.busy = false;
  }

  /** Called from SelectionTracker on Escape key. */
  onEscapePressed(): void {
    if (this.overlayVisible) {
      this.overlayVisible = false;
      this.overlay?.hide();
      this.lastEvent = null;
    }
  }

  // -----------------------------------------------------------------------
  // Lifecycle
  // -----------------------------------------------------------------------

  destroy(): void {
    this.overlay?.destroy();
    console.log("[OverlayManager] Destroyed");
  }
}
