/**
 * Memory Policy Engine
 *
 * Enforces privacy-aware storage rules for user memory.
 */

export type MemoryCategory = "preference" | "interest" | "topic" | "creator" | "marketplace";

export interface MemoryPolicy {
  category: MemoryCategory;
  allowed: boolean;
  reason?: string;
}

export interface PolicyCheckResult {
  allowed: boolean;
  reason: string;
  category: MemoryCategory;
}

/**
 * Memory Policy Engine
 */
export class MemoryPolicyEngine {
  private policies: Map<MemoryCategory, MemoryPolicy> = new Map();
  private blockedKeywords: Set<string> = new Set();
  private allowedPrefixes: Set<string> = new Set();

  constructor() {
    this.initializeDefaultPolicies();
    this.initializeBlockedKeywords();
    this.initializeAllowedPrefixes();
  }

  /**
   * Initialize default policies
   */
  private initializeDefaultPolicies(): void {
    this.policies.set("preference", { category: "preference", allowed: true });
    this.policies.set("interest", { category: "interest", allowed: true });
    this.policies.set("topic", { category: "topic", allowed: true });
    this.policies.set("creator", { category: "creator", allowed: true });
    this.policies.set("marketplace", { category: "marketplace", allowed: true });
  }

  /**
   * Initialize blocked keywords
   */
  private initializeBlockedKeywords(): void {
    this.blockedKeywords.add("password");
    this.blockedKeywords.add("secret");
    this.blockedKeywords.add("token");
    this.blockedKeywords.add("apikey");
    this.blockedKeywords.add("credit_card");
    this.blockedKeywords.add("ssn");
    this.blockedKeywords.add("social_security");
    this.blockedKeywords.add("private_key");
    this.blockedKeywords.add("auth");
    this.blockedKeywords.add("oauth");
  }

  /**
   * Initialize allowed prefixes
   */
  private initializeAllowedPrefixes(): void {
    this.allowedPrefixes.add("user_");
    this.allowedPrefixes.add("pref_");
    this.allowedPrefixes.add("interest_");
    this.allowedPrefixes.add("topic_");
    this.allowedPrefixes.add("creator_");
    this.allowedPrefixes.add("marketplace_");
  }

  /**
   * Check if key is allowed
   */
  private isKeyAllowed(key: string): boolean {
    const lowerKey = key.toLowerCase();

    // Check blocked keywords
    for (const blocked of this.blockedKeywords) {
      if (lowerKey.includes(blocked)) {
        return false;
      }
    }

    // Check allowed prefixes
    for (const prefix of this.allowedPrefixes) {
      if (lowerKey.startsWith(prefix)) {
        return true;
      }
    }

    // Allow if not blocked and reasonable length
    return key.length > 0 && key.length < 100;
  }

  /**
   * Check if value is safe
   */
  private isValueSafe(value: unknown): boolean {
    if (typeof value === "string") {
      const lowerValue = value.toLowerCase();

      // Check for sensitive patterns
      if (lowerValue.includes("password")) return false;
      if (lowerValue.includes("secret")) return false;
      if (lowerValue.includes("token")) return false;
      if (lowerValue.includes("apikey")) return false;
      if (lowerValue.includes("credit")) return false;

      return true;
    }

    if (typeof value === "number") {
      return true;
    }

    if (typeof value === "boolean") {
      return true;
    }

    if (Array.isArray(value)) {
      return value.every((v) => this.isValueSafe(v));
    }

    if (typeof value === "object" && value !== null) {
      for (const [k, v] of Object.entries(value)) {
        if (!this.isKeyAllowed(k) || !this.isValueSafe(v)) {
          return false;
        }
      }
      return true;
    }

    return false;
  }

  /**
   * Check if memory can be stored
   */
  checkMemoryStorage(category: MemoryCategory, key: string, value: unknown): PolicyCheckResult {
    // Check category policy
    const policy = this.policies.get(category);
    if (!policy || !policy.allowed) {
      return {
        allowed: false,
        reason: `Memory category '${category}' is not allowed for storage`,
        category,
      };
    }

    // Check key
    if (!this.isKeyAllowed(key)) {
      return {
        allowed: false,
        reason: `Memory key '${key}' contains sensitive information and cannot be stored`,
        category,
      };
    }

    // Check value
    if (!this.isValueSafe(value)) {
      return {
        allowed: false,
        reason: `Memory value contains sensitive information and cannot be stored`,
        category,
      };
    }

    return {
      allowed: true,
      reason: "Memory can be safely stored",
      category,
    };
  }

  /**
   * Set category policy
   */
  setCategoryPolicy(category: MemoryCategory, allowed: boolean, reason?: string): void {
    this.policies.set(category, { category, allowed, reason });
  }

  /**
   * Get category policy
   */
  getCategoryPolicy(category: MemoryCategory): MemoryPolicy | null {
    return this.policies.get(category) || null;
  }

  /**
   * Add blocked keyword
   */
  addBlockedKeyword(keyword: string): void {
    this.blockedKeywords.add(keyword.toLowerCase());
  }

  /**
   * Add allowed prefix
   */
  addAllowedPrefix(prefix: string): void {
    this.allowedPrefixes.add(prefix.toLowerCase());
  }

  /**
   * Get blocked keywords
   */
  getBlockedKeywords(): string[] {
    return Array.from(this.blockedKeywords);
  }

  /**
   * Get allowed prefixes
   */
  getAllowedPrefixes(): string[] {
    return Array.from(this.allowedPrefixes);
  }

  /**
   * Get all policies
   */
  getAllPolicies(): MemoryPolicy[] {
    return Array.from(this.policies.values());
  }

  /**
   * Reset to default policies
   */
  resetToDefaults(): void {
    this.policies.clear();
    this.blockedKeywords.clear();
    this.allowedPrefixes.clear();

    this.initializeDefaultPolicies();
    this.initializeBlockedKeywords();
    this.initializeAllowedPrefixes();
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalCategories: number;
    allowedCategories: number;
    blockedKeywords: number;
    allowedPrefixes: number;
  } {
    const allowedCategories = Array.from(this.policies.values()).filter((p) => p.allowed).length;

    return {
      totalCategories: this.policies.size,
      allowedCategories,
      blockedKeywords: this.blockedKeywords.size,
      allowedPrefixes: this.allowedPrefixes.size,
    };
  }
}

// Export factory function
export function createMemoryPolicyEngine(): MemoryPolicyEngine {
  return new MemoryPolicyEngine();
}
