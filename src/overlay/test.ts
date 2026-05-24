/** Overlay test. Run: npx tsx src/overlay/test.ts */
import { startHost, showOverlay, hideOverlay, stopHost } from "./powershell.js";

async function main() {
  console.log("=== Overlay Test ===");
  await startHost();
  console.log("Host started. Showing overlay at (500,300) for 5s...");
  showOverlay(500, 300);
  await new Promise((r) => setTimeout(r, 5000));
  hideOverlay();
  stopHost();
  console.log("Done.");
}
main().catch(console.error);
