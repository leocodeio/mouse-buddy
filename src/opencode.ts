import { execSync } from "child_process";
import type { MouseBuddyConfig } from "./types.js";

const OPENCODE_BINARIES = ["opencode", "opencode-cli"];

interface ExecResult {
  stdout: string;
  stderr: string;
}

function execWithCapture(cmd: string, timeout = 30000): ExecResult {
  try {
    const stdout = execSync(cmd, {
      timeout,
      encoding: "utf-8",
      windowsHide: true,
    });
    return { stdout: stdout || "", stderr: "" };
  } catch (err: any) {
    return {
      stdout: err.stdout || "",
      stderr: err.stderr || err.message || "",
    };
  }
}

export function detectOpenCode(): boolean {
  for (const binary of OPENCODE_BINARIES) {
    try {
      const cmd = process.platform === "win32"
        ? `where ${binary}`
        : `which ${binary}`;
      execSync(cmd, { stdio: "pipe", windowsHide: true });
      return true;
    } catch {
      continue;
    }
  }
  return false;
}

export function getOpenCodeVersion(): string | null {
  for (const binary of OPENCODE_BINARIES) {
    try {
      const { stdout } = execWithCapture(`${binary} --version`);
      if (stdout.trim()) return stdout.trim();
    } catch {
      continue;
    }
  }
  return null;
}

export function improveGrammar(
  selectedText: string,
  config?: MouseBuddyConfig
): string {
  const model = config?.model;
  const prompt = `Improve grammar for the following text. Preserve the original tone, style, and meaning. Return ONLY the improved text without explanations or labels:\n\n${selectedText}`;

  const escapedPrompt = prompt
    .replace(/"/g, '\\"')
    .replace(/\n/g, " ")
    .replace(/\r/g, "");

  // Only pass -m if a specific model is configured; omit to use OpenCode's default
  const modelFlag = model ? `-m ${model}` : "";
  const cmd = `opencode run ${modelFlag} "${escapedPrompt}"`.trim();

  const { stdout, stderr } = execWithCapture(cmd, 60000);

  const output = (stdout || "").trim();
  const errorOutput = (stderr || "").trim();

  if (!output && errorOutput) {
    throw new Error(`OpenCode error: ${errorOutput}`);
  }

  if (!output) {
    throw new Error("No output received from OpenCode CLI");
  }

  // Clean up the output — remove any explanatory prefix that OpenCode might add
  let cleaned = output;

  // Remove common AI prefixes
  const prefixes = [
    "Here's the improved version:",
    "Improved text:",
    "Corrected version:",
    "Here is the corrected text:",
  ];

  for (const prefix of prefixes) {
    if (cleaned.startsWith(prefix)) {
      cleaned = cleaned.slice(prefix.length).trim();
      break;
    }
  }

  // Remove markdown code blocks if present
  cleaned = cleaned.replace(/^```[\s\S]*?\n/, "").replace(/\n```$/, "");

  // Strip trailing model metadata lines (e.g., "> Sisyphus - Ultraworker · deepseek-v4-flash")
  cleaned = cleaned.replace(/\n> .*$/s, "").trim();

  return cleaned || selectedText; // Fallback to original if empty
}
