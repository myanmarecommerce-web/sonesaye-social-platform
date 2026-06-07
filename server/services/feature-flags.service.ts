/**
 * Feature Flags Service
 *
 * Controls Ask Sonesaye MVP feature availability for internal testing.
 *
 * Flags:
 * - AI_ENABLED: Master switch for all AI features
 * - AI_SEARCH: Enable search functionality
 * - AI_SUMMARIZATION: Enable summarization
 * - AI_RECOMMENDATIONS: Enable recommendations
 * - AI_HELP: Enable platform help
 */

export interface FeatureFlags {
  AI_ENABLED: boolean;
  AI_SEARCH: boolean;
  AI_SUMMARIZATION: boolean;
  AI_RECOMMENDATIONS: boolean;
  AI_HELP: boolean;
}

export interface UserFeatureAccess {
  userId: string;
  isAdmin: boolean;
  isTester: boolean;
  flags: FeatureFlags;
}

export class FeatureFlagsService {
  // Default flags for MVP (all disabled for internal testing)
  private defaultFlags: FeatureFlags = {
    AI_ENABLED: false,
    AI_SEARCH: false,
    AI_SUMMARIZATION: false,
    AI_RECOMMENDATIONS: false,
    AI_HELP: false,
  };

  // Flags for admins (all enabled)
  private adminFlags: FeatureFlags = {
    AI_ENABLED: true,
    AI_SEARCH: true,
    AI_SUMMARIZATION: true,
    AI_RECOMMENDATIONS: true,
    AI_HELP: true,
  };

  // Flags for internal testers (all enabled)
  private testerFlags: FeatureFlags = {
    AI_ENABLED: true,
    AI_SEARCH: true,
    AI_SUMMARIZATION: true,
    AI_RECOMMENDATIONS: true,
    AI_HELP: true,
  };

  // List of internal tester user IDs (would come from config/database)
  private internalTesters: Set<string> = new Set([
    // TODO: Add internal tester user IDs
  ]);

  /**
   * Get feature flags for a user
   */
  getFeatureFlags(
    userId: string,
    userRole?: string
  ): UserFeatureAccess {
    const isAdmin = userRole === "admin" || userRole === "super_admin";
    const isTester = this.internalTesters.has(userId);

    let flags: FeatureFlags;

    if (isAdmin) {
      flags = { ...this.adminFlags };
    } else if (isTester) {
      flags = { ...this.testerFlags };
    } else {
      flags = { ...this.defaultFlags };
    }

    return {
      userId,
      isAdmin,
      isTester,
      flags,
    };
  }

  /**
   * Check if a specific feature is enabled for a user
   */
  isFeatureEnabled(
    userId: string,
    feature: keyof FeatureFlags,
    userRole?: string
  ): boolean {
    const access = this.getFeatureFlags(userId, userRole);
    return access.flags[feature];
  }

  /**
   * Check if user has access to Ask Sonesaye
   */
  hasAIAccess(userId: string, userRole?: string): boolean {
    return this.isFeatureEnabled(userId, "AI_ENABLED", userRole);
  }

  /**
   * Add user to internal testers
   */
  addInternalTester(userId: string): void {
    this.internalTesters.add(userId);
  }

  /**
   * Remove user from internal testers
   */
  removeInternalTester(userId: string): void {
    this.internalTesters.delete(userId);
  }

  /**
   * Check if user is internal tester
   */
  isInternalTester(userId: string): boolean {
    return this.internalTesters.has(userId);
  }

  /**
   * Get all internal testers
   */
  getInternalTesters(): string[] {
    return Array.from(this.internalTesters);
  }

  /**
   * Enable feature for all users
   */
  enableFeatureGlobally(feature: keyof FeatureFlags): void {
    this.defaultFlags[feature] = true;
  }

  /**
   * Disable feature for all users
   */
  disableFeatureGlobally(feature: keyof FeatureFlags): void {
    this.defaultFlags[feature] = false;
  }

  /**
   * Get feature flag status
   */
  getFeatureFlagStatus(): FeatureFlags {
    return { ...this.defaultFlags };
  }
}

export const featureFlagsService = new FeatureFlagsService();
