import { MouseBuddyState } from "./types.js";
import { ErrorInfo } from "./error-handler.js";

export type StateListener = (state: MouseBuddyState, errorInfo?: ErrorInfo) => void;

export class AppState {
  private currentState: MouseBuddyState = "starting";
  private listeners: StateListener[] = [];
  private lastError: ErrorInfo | null = null;

  get(): MouseBuddyState {
    return this.currentState;
  }

  getLastError(): ErrorInfo | null {
    return this.lastError;
  }

  set(state: MouseBuddyState, errorInfo?: ErrorInfo): void {
    if (this.currentState === state) return; // No change
    this.currentState = state;
    if (errorInfo) this.lastError = errorInfo;
    this.notify();
  }

  onStateChange(listener: StateListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener(this.currentState, this.lastError || undefined);
    }
  }

  reset(): void {
    this.currentState = "starting";
    this.lastError = null;
  }
}

export const appState = new AppState();
