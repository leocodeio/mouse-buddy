import { ConfigStore } from "./config-store.js";
import type { MouseBuddyConfig } from "./types.js";

interface AuthResult {
  userId: string;
  tokenId: string;
}

export class AuthClient {
  private store: ConfigStore;
  private cachedConfig: MouseBuddyConfig | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.store = new ConfigStore();
  }

  getStore(): ConfigStore {
    return this.store;
  }

  async validateSession(): Promise<AuthResult | null> {
    const token = this.store.getToken();
    if (!token) return null;

    try {
      const res = await fetch(`${this.store.getServerUrl()}/api/mouse-buddy/token-validate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json() as { userId: string; tokenId: string };
        // Start config polling after successful auth
        this.startPolling(300000);
        return { userId: data.userId, tokenId: data.tokenId };
      }
    } catch {
      // Network error — return null
    }
    return null;
  }

  async getConfig(forceRefresh = false): Promise<MouseBuddyConfig> {
    if (this.cachedConfig && !forceRefresh) {
      return this.cachedConfig;
    }

    const token = this.store.getToken();
    if (!token) {
      this.cachedConfig = { provider: "open-code", model: undefined, enabled: true };
      return this.cachedConfig;
    }

    try {
      const serverUrl = this.store.getServerUrl();
      const res = await fetch(`${serverUrl}/api/trpc/mouseBuddy.getConfig`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = (await res.json()) as {
          result?: { data?: { provider?: string; model?: string; enabled?: boolean } };
        };
        this.cachedConfig = {
          provider: data.result?.data?.provider || "open-code",
          model: data.result?.data?.model || undefined,
          enabled: data.result?.data?.enabled,
        };
        return this.cachedConfig;
      }
    } catch {
      // Network error — use cached or default
    }

    this.cachedConfig = this.cachedConfig || { provider: "open-code", model: undefined, enabled: true };
    return this.cachedConfig;
  }

  startPolling(intervalMs = 300000): void {
    this.stopPolling();
    this.pollTimer = setInterval(async () => {
      try {
        await this.getConfig(true);
        console.log("[AuthClient] Config refreshed");
      } catch {
        console.warn("[AuthClient] Config refresh failed, using cached");
      }
    }, intervalMs);
  }

  stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  clearCache(): void {
    this.cachedConfig = null;
  }

  getEnabled(): boolean {
    return this.cachedConfig?.enabled ?? true;
  }
}
