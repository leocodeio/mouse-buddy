import * as fs from "fs";
import * as path from "path";
import * as os from "os";

const MOUSE_BUDDY_DIR = path.join(os.homedir(), ".mouse-buddy");
const TOKEN_FILE = path.join(MOUSE_BUDDY_DIR, "token");
const CONFIG_FILE = path.join(MOUSE_BUDDY_DIR, "config.json");

interface LocalConfig {
  serverUrl: string;
}

const DEFAULT_CONFIG: LocalConfig = {
  serverUrl: "http://localhost:3003",
};

export class ConfigStore {
  private config: LocalConfig;

  constructor() {
    this.ensureDir();
    this.config = this.readConfig();
  }

  private ensureDir(): void {
    if (!fs.existsSync(MOUSE_BUDDY_DIR)) {
      fs.mkdirSync(MOUSE_BUDDY_DIR, { recursive: true, mode: 0o700 });
    }
  }

  private readConfig(): LocalConfig {
    try {
      if (fs.existsSync(CONFIG_FILE)) {
        const data = fs.readFileSync(CONFIG_FILE, "utf-8");
        return { ...DEFAULT_CONFIG, ...JSON.parse(data) };
      }
    } catch {
      // Ignore parse errors, use defaults
    }
    return { ...DEFAULT_CONFIG };
  }

  private saveConfig(): void {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(this.config, null, 2), { mode: 0o600 });
  }

  getServerUrl(): string {
    return this.config.serverUrl;
  }

  setServerUrl(url: string): void {
    this.config.serverUrl = url;
    this.saveConfig();
  }

  getToken(): string | null {
    try {
      if (fs.existsSync(TOKEN_FILE)) {
        return fs.readFileSync(TOKEN_FILE, "utf-8").trim();
      }
    } catch {
      // Ignore read errors
    }
    return null;
  }

  saveToken(token: string): void {
    fs.writeFileSync(TOKEN_FILE, token, { mode: 0o600, encoding: "utf-8" });
  }

  clearToken(): void {
    try {
      if (fs.existsSync(TOKEN_FILE)) {
        fs.unlinkSync(TOKEN_FILE);
      }
    } catch {
      // Ignore
    }
  }

  clearAll(): void {
    this.clearToken();
    // Reset config to defaults
    this.config = { ...DEFAULT_CONFIG };
    this.saveConfig();
  }
}
