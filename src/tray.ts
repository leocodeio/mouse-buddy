import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const systray = _require("systray2");
const SysTray = systray.default || systray;

import type { MouseBuddyState } from "./types.js";

export interface TrayCallbacks {
  onQuit: () => void;
  onOpenDashboard: () => void;
}

const TOOLTIPS: Record<MouseBuddyState, string> = {
  starting: "Mouse Buddy — Starting...",
  ready: "Mouse Buddy — Ready",
  disconnected: "Mouse Buddy — Disconnected",
  offline: "Mouse Buddy — Offline",
  error: "Mouse Buddy — Error",
};

let instance: any = null;

export class SystemTray {
  private state: MouseBuddyState = "starting";
  private callbacks: TrayCallbacks;

  constructor(callbacks: TrayCallbacks) {
    this.callbacks = callbacks;
  }

  async init(): Promise<void> {
    try {
      instance = new SysTray({
        menu: {
          icon: "", // default icon
          title: "Mouse Buddy",
          tooltip: TOOLTIPS[this.state],
          items: [
            { title: "Open Dashboard", tooltip: "Open settings page", checked: false, enabled: true },
            SysTray.separator,
            { title: "Quit", tooltip: "Exit Mouse Buddy", checked: false, enabled: true },
          ],
        },
        debug: false,
        copyDir: true,
      });

      await instance.ready();

      instance.onClick((action: any) => {
        const title = action.item?.title;
        if (title === "Open Dashboard") {
          this.callbacks.onOpenDashboard();
        } else if (title === "Quit") {
          this.callbacks.onQuit();
        }
      });

      console.log("[Tray] Icon created");
    } catch (err: any) {
      console.warn("[Tray] systray2 not available:", err.message);
      console.log("[Tray] Running in console mode (Ctrl+C to quit)");
    }
  }

  setState(newState: MouseBuddyState): void {
    this.state = newState;
    const tooltip = TOOLTIPS[this.state];
    console.log(`[Tray] ${tooltip}`);

    if (instance) {
      instance.sendAction({
        type: "update-menu",
        menu: {
          icon: "",
          title: "Mouse Buddy",
          tooltip,
          items: [
            { title: "Open Dashboard", tooltip: "Open settings page", checked: false, enabled: true },
            SysTray.separator,
            { title: "Quit", tooltip: "Exit Mouse Buddy", checked: false, enabled: true },
          ],
        },
      }).catch(() => {});
    }
  }

  destroy(): void {
    if (instance) {
      instance.kill(false).catch(() => {});
      instance = null;
    }
  }
}
