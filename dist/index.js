import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { SystemTray } from "./tray.js";
export function parseArgs() {
    const args = process.argv.slice(2);
    const testMode = args.includes("--test");
    const configIndex = args.indexOf("--config");
    const configPath = configIndex !== -1 && configIndex + 1 < args.length
        ? args[configIndex + 1]
        : undefined;
    return { testMode, configPath };
}
function loadConfig(configPath) {
    const path = configPath ?? resolve(process.cwd(), "config.json");
    if (existsSync(path)) {
        try {
            return JSON.parse(readFileSync(path, "utf-8"));
        }
        catch {
            console.error("Failed to parse config file, using defaults.");
        }
    }
    return { provider: "clipboard" };
}
async function main() {
    const { testMode } = parseArgs();
    const config = loadConfig();
    const tray = new SystemTray({
        onQuit: () => {
            console.log("Quitting...");
            process.exit(0);
        },
        onOpenDashboard: () => {
            console.log("Opening dashboard...");
            // TODO: Open browser to dashboard URL
        },
    });
    let state = "starting";
    console.log("Mouse Buddy starting...");
    if (testMode) {
        console.log("Test mode enabled");
    }
    console.log(`Provider: ${config.provider}`);
    if (config.model) {
        console.log(`Model: ${config.model}`);
    }
    await tray.init();
    tray.setState("ready");
    state = "ready";
    console.log(`Mouse Buddy is ${state}`);
    // Keep process alive for tray
    process.on("SIGINT", () => {
        tray.destroy();
        process.exit(0);
    });
    process.on("SIGTERM", () => {
        tray.destroy();
        process.exit(0);
    });
}
main().catch(console.error);
//# sourceMappingURL=index.js.map