import { EventEmitter } from "events";
import clipboardy from "clipboardy";
import type { SelectionEvent } from "./types.js";
import { getCursorPosition } from "./overlay/powershell.js";

const POLL_MS = 300;
const MIN_LENGTH = 10;
const MAX_LENGTH = 5000;

export class SelectionTracker extends EventEmitter {
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private lastText = "";

  async init(): Promise<void> {
    this.lastText = this.readClipboard();
    this.pollTimer = setInterval(() => this.tick(), POLL_MS);
    console.log("[SelectionTracker] Clipboard polling every 300ms");
    this.emit("ready");
  }

  private tick(): void {
    const text = this.readClipboard();
    if (text === this.lastText) return;
    this.lastText = text;
    if (!text || text.length < MIN_LENGTH) return;

    const truncated = text.length > MAX_LENGTH ? text.substring(0, MAX_LENGTH) : text;
    const cursor = getCursorPosition();

    this.emit("text-selected", {
      text: truncated,
      x: cursor?.x ?? 0,
      y: cursor?.y ?? 0,
      appName: "clipboard",
    } as SelectionEvent);
  }

  private readClipboard(): string {
    try { return (clipboardy.readSync() || "").trim(); } catch { return ""; }
  }

  destroy(): void {
    if (this.pollTimer) { clearInterval(this.pollTimer); this.pollTimer = null; }
    this.removeAllListeners();
  }
}
