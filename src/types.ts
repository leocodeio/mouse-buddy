export interface MouseBuddyConfig {
  provider: string;
  model?: string;
  enabled?: boolean;
}

export type MouseBuddyState =
  | "starting"
  | "ready"
  | "disconnected"
  | "offline"
  | "error";

export interface SelectionEvent {
  text: string;
  x: number;
  y: number;
  appName: string;
}

/** Screen coordinate for overlay positioning. */
export interface OverlayPosition {
  x: number;
  y: number;
}
