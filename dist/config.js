export class ConfigStore {
    serverUrl;
    constructor(serverUrl) {
        this.serverUrl = serverUrl;
    }
    async loadToken() {
        return null;
    }
    async storeToken(token) {
        // stub — will implement persistence later
    }
    async getConfig() {
        return null;
    }
}
//# sourceMappingURL=config.js.map