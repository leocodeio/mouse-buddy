import { SelectionTracker } from "./selection-tracker";
import { SystemTray } from "./tray";
import { OverlayManager } from "./overlay-manager";
import { AuthClient } from "./auth";
import { appState } from "./state";
import { classifyError, getRecoveryMessage } from "./error-handler";
import { SelectionEvent } from "./types";
import { execSync } from "child_process";
import { GlobalHotkey, isButtonPressed } from "keysender";
import { ConfigStore } from "./config-store.js";

let overlayManager: OverlayManager | null = null;
let tracker: SelectionTracker | null = null;
let tray: SystemTray | null = null;
let authClient: AuthClient | null = null;

async function main() {
  console.log("=== Mouse Buddy v0.1.0 ===");

  // Initialize system tray
  tray = new SystemTray({
    onQuit: () => {
      cleanup();
      process.exit(0);
    },
    onOpenDashboard: () => {
      const store = new ConfigStore();
      const url = store.getServerUrl();
      try {
        execSync(`start "" "${url}/mouse-buddy"`, { windowsHide: true, timeout: 2000 });
      } catch {
        console.warn("[Main] Could not open browser");
      }
    },
  });
  await tray.init();

  // Initialize selection tracker
  tracker = new SelectionTracker();
  
  tracker.on("ready", () => {
    console.log("[Main] Selection tracker ready");
    tray?.setState("ready");
  });
  
  // Wire error handler with typed error classification
  tracker.on("error", (err: Error) => {
    const errorInfo = classifyError(err);
    appState.set("error", errorInfo);
    tray?.setState("error");
    console.error("[Main]", getRecoveryMessage(errorInfo));
  });

  await tracker.init();
  tray.setState("ready");

  // Initialize auth client (fetches config, validates sessions)
  authClient = new AuthClient();

  // Initialize overlay manager (manages overlay + AI pipeline)
  overlayManager = new OverlayManager(tray, authClient);
  await overlayManager.init();
  
  // Wire text selection → overlay show
  tracker.on("text-selected", (event: SelectionEvent) => {
    overlayManager?.onTextSelected(event);
  });

  // Wire Enter key → grammar pipeline trigger
  tracker.on("enter-pressed", () => {
    overlayManager?.onEnterPressed();
  });

  // Wire Escape key → overlay dismiss
  tracker.on("escape-pressed", () => {
    overlayManager?.onEscapePressed();
  });

  // Start config polling (fetch latest config from backend every 5 min)
  authClient.startPolling(300000);

  // Heartbeat: ping backend every 30s to show "Connected" in dashboard
  const store = authClient.getStore();
  setInterval(async () => {
    const token = store.getToken();
    if (!token) return;
    try {
      await fetch(`${store.getServerUrl()}/api/mouse-buddy/heartbeat`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Silently ignore — dashboard shows "Disconnected"
    }
  }, 30000);

  // Handle shutdown
  process.on("SIGINT", () => {
    console.log("\n[Main] Shutting down...");
    cleanup();
    process.exit(0);
  });
  
  process.on("SIGTERM", () => {
    console.log("[Main] Shutting down...");
    cleanup();
    process.exit(0);
  });

  // Register global hotkey: Ctrl+Alt+M → bring dot to current desktop
  try {
    new GlobalHotkey({
      key: "m",
      mode: "once",
      action() {
        if (isButtonPressed("keyboard", "ctrl") && isButtonPressed("keyboard", "alt")) {
          import("./overlay/powershell.js").then((mod) => {
            mod.bringToCurrentDesktop();
          }).catch((err) => {
            console.error("[Main] Hotkey bring failed:", err.message);
          });
        }
      },
    });
  } catch (err) {
    console.warn("[Main] Could not register global hotkey:", (err as Error).message);
  }

  // Terminal stdin listener — type "bring" to move dot to current desktop
  try {
    process.stdin?.setEncoding("utf-8");
    if (process.stdin?.isTTY) process.stdin.setRawMode?.(true);
  } catch {}
  process.stdin?.on("data", (chunk: string) => {
    const cmd = chunk.toString().trim().toLowerCase();
    if (cmd === "bring" || cmd === "b") {
      console.log("[Main] Bringing dot to current desktop...");
      import("./overlay/powershell.js").then((mod) => {
        mod.bringToCurrentDesktop();
      }).catch((err) => {
        console.error("[Main] Bring failed:", err.message);
      });
    } else if (cmd === "quit" || cmd === "q") {
      cleanup();
      process.exit(0);
    } else if (cmd === "help" || cmd === "h") {
      console.log("Commands: bring|b - move dot to current desktop, quit|q - exit, help|h - this message");
    }
  });

  console.log("[Main] Mouse Buddy ready — select text and copy (Ctrl+C) to improve grammar");
}

function cleanup(): void {
  overlayManager?.destroy();
  tracker?.destroy();
  tray?.destroy();
  authClient?.stopPolling();
  // stop host (will add in next task)
}

main().catch((err) => {
  console.error("[Main] Fatal error:", err);
  tray?.setState("error");
  process.exit(1);
});
