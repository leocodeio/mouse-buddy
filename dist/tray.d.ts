import type { MouseBuddyState } from "./types.js";
export interface TrayCallbacks {
    onQuit: () => void;
    onOpenDashboard: () => void;
}
export declare class SystemTray {
    private state;
    private callbacks;
    constructor(callbacks: TrayCallbacks);
    init(): Promise<void>;
    setState(state: MouseBuddyState): void;
    private updateTooltip;
    destroy(): void;
}
//# sourceMappingURL=tray.d.ts.map