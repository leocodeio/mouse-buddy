import { detectOpenCode, improveGrammar, getOpenCodeVersion } from "./opencode.js";
import { copyToClipboard, notifySuccess, notifyError } from "./clipboard.js";
import { AuthClient } from "./auth.js";
export class GrammarPipeline {
  private busy = false;

  constructor(private auth: AuthClient) {}

  async process(text: string): Promise<{ success: boolean; message?: string }> {
    if (this.busy) {
      console.log("[GrammarPipeline] Busy, skipping");
      return { success: false, message: "Busy" };
    }

    this.busy = true;

    try {
      // Check OpenCode availability
      if (!detectOpenCode()) {
        const msg = "OpenCode CLI not found. Install: npm install -g opencode-cli";
        notifyError(msg);
        return { success: false, message: msg };
      }

      // Get config
      const config = await this.auth.getConfig();
      console.log(`[GrammarPipeline] Provider=${config.provider}, model=${config.model || "default"}`);

      // Run grammar improvement
      console.time("[GrammarPipeline] AI call");
      const improved = improveGrammar(text, config);
      console.timeEnd("[GrammarPipeline] AI call");

      // Copy to clipboard
      copyToClipboard(improved);
      notifySuccess();

      console.log(`[GrammarPipeline] Done: ${text.length} → ${improved.length} chars`);
      return { success: true };
    } catch (err: any) {
      notifyError(err.message || "Grammar improvement failed");
      console.error("[GrammarPipeline] Error:", err.message);
      return { success: false, message: err.message };
    } finally {
      this.busy = false;
    }
  }

  isBusy(): boolean {
    return this.busy;
  }
}
