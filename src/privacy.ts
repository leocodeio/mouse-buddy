/**
 * Privacy configuration for Mouse Buddy.
 * 
 * All privacy-sensitive settings are centralized here.
 * Never hardcode privacy limits in implementation files.
 */

export const PRIVACY_CONFIG = {
  /** Minimum text length to process (ignore accidental selections) */
  minLength: 10,

  /** Maximum text length sent to AI (truncated to prevent abuse) */
  maxLength: 5000,

  /**
   * Whether to exclude password/secure field selections.
   * selection-hook provides controlType info for this.
   */
  excludePasswordFields: true,

  /**
   * App names whose text should never be captured.
   * Supports partial matches (e.g., "password" matches "Password Manager")
   * Empty array = no app-level blocking.
   */
  blockedApps: [] as string[],

  /** Whether to log the selected text for debugging (false in production) */
  DEBUG_LOG_TEXT: false,
};

/**
 * Check if a selection should be ignored for privacy reasons.
 */
export function shouldExcludeSelection(
  text: string,
  appName: string,
  isPassword?: boolean,
  controlType?: string
): { excluded: boolean; reason?: string } {
  // Password field check
  if (PRIVACY_CONFIG.excludePasswordFields && (isPassword || controlType === "password")) {
    return { excluded: true, reason: "password field" };
  }

  // Length checks
  const trimmed = (text || "").trim();
  if (trimmed.length < PRIVACY_CONFIG.minLength) {
    return { excluded: true, reason: `too short (${trimmed.length} < ${PRIVACY_CONFIG.minLength})` };
  }

  // App blocklist
  for (const blocked of PRIVACY_CONFIG.blockedApps) {
    if (appName.toLowerCase().includes(blocked.toLowerCase())) {
      return { excluded: true, reason: `blocked app: ${appName}` };
    }
  }

  return { excluded: false };
}

/**
 * Truncate text to maximum allowed length.
 * Returns truncated text and whether truncation occurred.
 */
export function truncateSelection(text: string): { text: string; truncated: boolean } {
  if (text.length > PRIVACY_CONFIG.maxLength) {
    return {
      text: text.substring(0, PRIVACY_CONFIG.maxLength),
      truncated: true,
    };
  }
  return { text, truncated: false };
}
