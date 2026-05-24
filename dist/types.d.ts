export interface MouseBuddyConfig {
    provider: string;
    model?: string;
}
export type MouseBuddyState = "starting" | "ready" | "disconnected" | "offline" | "error";
export interface SelectionEvent {
    text: string;
    x: number;
    y: number;
    appName: string;
}
//# sourceMappingURL=types.d.ts.map