export class SystemTray {
    state = "starting";
    callbacks;
    constructor(callbacks) {
        this.callbacks = callbacks;
    }
    async init() {
        // TODO: Implement actual tray icon using windows-trayicon or @napi-rs/sys-tray
        // For now, log that tray would be created
        console.log("[Tray] System tray initialized");
        console.log("[Tray] Context menu: Quit, Show Dashboard");
        this.updateTooltip();
    }
    setState(state) {
        this.state = state;
        this.updateTooltip();
    }
    updateTooltip() {
        const tooltips = {
            starting: "Mouse Buddy — Starting...",
            ready: "Mouse Buddy — Ready",
            disconnected: "Mouse Buddy — Disconnected",
            offline: "Mouse Buddy — Offline",
            error: "Mouse Buddy — Error",
        };
        console.log(`[Tray] Tooltip: ${tooltips[this.state]}`);
    }
    destroy() {
        console.log("[Tray] Cleaning up tray icon");
    }
}
//# sourceMappingURL=tray.js.map