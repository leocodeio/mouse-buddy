import type { MouseBuddyConfig } from "./types.js";
export declare class ConfigStore {
    private serverUrl;
    constructor(serverUrl: string);
    loadToken(): Promise<string | null>;
    storeToken(token: string): Promise<void>;
    getConfig(): Promise<MouseBuddyConfig | null>;
}
//# sourceMappingURL=config.d.ts.map