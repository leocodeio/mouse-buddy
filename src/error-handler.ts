export class TokenExpiredError extends Error {
  constructor() {
    super("API token expired or invalid");
    this.name = "TokenExpiredError";
  }
}

export class OpenCodeNotFoundError extends Error {
  constructor() {
    super("OpenCode CLI not found");
    this.name = "OpenCodeNotFoundError";
  }
}

export class NetworkError extends Error {
  constructor(message?: string) {
    super(message || "Cannot reach server");
    this.name = "NetworkError";
  }
}

export class AITimeoutError extends Error {
  constructor() {
    super("AI response timed out");
    this.name = "AITimeoutError";
  }
}

export interface ErrorInfo {
  type: "token-expired" | "opencode-not-found" | "network" | "ai-timeout" | "unknown";
  title: string;
  message: string;
  recoveryAction: string;
}

const errorRegistry: Record<string, (err: Error) => ErrorInfo> = {
  TokenExpiredError: () => ({
    type: "token-expired",
    title: "Token Expired",
    message: "Your API token has expired or is invalid.",
    recoveryAction: "Generate a new token from the Mouse Buddy dashboard.",
  }),
  OpenCodeNotFoundError: () => ({
    type: "opencode-not-found",
    title: "OpenCode Not Found",
    message: "OpenCode CLI is not installed or not in your PATH.",
    recoveryAction: "Install it with: npm install -g opencode-cli",
  }),
  NetworkError: () => ({
    type: "network",
    title: "Network Error",
    message: "Cannot reach the Mouse Buddy server.",
    recoveryAction: "Check your connection and server URL.",
  }),
  AITimeoutError: () => ({
    type: "ai-timeout",
    title: "AI Timeout",
    message: "The AI took too long to respond.",
    recoveryAction: "Try again with shorter text.",
  }),
};

export function classifyError(err: Error): ErrorInfo {
  const classifier = errorRegistry[err.name];
  if (classifier) return classifier(err);
  return {
    type: "unknown",
    title: "Unexpected Error",
    message: err.message || "An unexpected error occurred.",
    recoveryAction: "Check the logs for details.",
  };
}

export function getRecoveryMessage(errorInfo: ErrorInfo): string {
  return `${errorInfo.title}: ${errorInfo.message}\n${errorInfo.recoveryAction}`;
}
