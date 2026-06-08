/**
 * Privacy Controls Service
 *
 * Manages user privacy preferences for personalization.
 */

export interface PrivacySettings {
  userId: string;
  personalizationEnabled: boolean;
  dataCollectionEnabled: boolean;
  interestExportAllowed: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface UserInterestExport {
  userId: string;
  interests: Record<string, number>;
  creators: Record<string, number>;
  products: Record<string, number>;
  groups: Record<string, number>;
  pages: Record<string, number>;
  arts_culture: Record<string, number>;
  exportedAt: number;
}

/**
 * Privacy Controls Service
 */
export class PrivacyControlsService {
  private settings: Map<string, PrivacySettings> = new Map();
  private exports: Map<string, UserInterestExport[]> = new Map();
  private resetHistory: Map<string, number[]> = new Map();

  /**
   * Initialize privacy settings for user
   */
  initializeSettings(userId: string): PrivacySettings {
    const settings: PrivacySettings = {
      userId,
      personalizationEnabled: true,
      dataCollectionEnabled: true,
      interestExportAllowed: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.settings.set(userId, settings);
    return settings;
  }

  /**
   * Get privacy settings
   */
  getSettings(userId: string): PrivacySettings | null {
    return this.settings.get(userId) || null;
  }

  /**
   * Disable personalization
   */
  disablePersonalization(userId: string): PrivacySettings | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    settings.personalizationEnabled = false;
    settings.updatedAt = Date.now();

    return settings;
  }

  /**
   * Enable personalization
   */
  enablePersonalization(userId: string): PrivacySettings | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    settings.personalizationEnabled = true;
    settings.updatedAt = Date.now();

    return settings;
  }

  /**
   * Disable data collection
   */
  disableDataCollection(userId: string): PrivacySettings | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    settings.dataCollectionEnabled = false;
    settings.updatedAt = Date.now();

    return settings;
  }

  /**
   * Enable data collection
   */
  enableDataCollection(userId: string): PrivacySettings | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    settings.dataCollectionEnabled = true;
    settings.updatedAt = Date.now();

    return settings;
  }

  /**
   * Check if personalization is enabled
   */
  isPersonalizationEnabled(userId: string): boolean {
    const settings = this.settings.get(userId);
    return settings?.personalizationEnabled ?? true;
  }

  /**
   * Check if data collection is enabled
   */
  isDataCollectionEnabled(userId: string): boolean {
    const settings = this.settings.get(userId);
    return settings?.dataCollectionEnabled ?? true;
  }

  /**
   * Export user interests
   */
  exportInterests(
    userId: string,
    interests: Record<string, number>,
    creators: Record<string, number>,
    products: Record<string, number>,
    groups: Record<string, number>,
    pages: Record<string, number>,
    arts_culture: Record<string, number>
  ): UserInterestExport {
    const settings = this.settings.get(userId);
    if (!settings || !settings.interestExportAllowed) {
      throw new Error("Interest export not allowed for this user");
    }

    const export_data: UserInterestExport = {
      userId,
      interests,
      creators,
      products,
      groups,
      pages,
      arts_culture,
      exportedAt: Date.now(),
    };

    if (!this.exports.has(userId)) {
      this.exports.set(userId, []);
    }

    this.exports.get(userId)!.push(export_data);

    // Keep only last 10 exports
    const userExports = this.exports.get(userId)!;
    if (userExports.length > 10) {
      userExports.shift();
    }

    return export_data;
  }

  /**
   * Get export history
   */
  getExportHistory(userId: string, limit: number = 5): UserInterestExport[] {
    const exports = this.exports.get(userId) || [];
    return exports.slice(-limit).reverse();
  }

  /**
   * Reset user interests
   */
  resetInterests(userId: string): boolean {
    const settings = this.settings.get(userId);
    if (!settings) return false;

    // Record reset in history
    if (!this.resetHistory.has(userId)) {
      this.resetHistory.set(userId, []);
    }

    this.resetHistory.get(userId)!.push(Date.now());

    // Keep only last 10 resets
    const history = this.resetHistory.get(userId)!;
    if (history.length > 10) {
      history.shift();
    }

    return true;
  }

  /**
   * Get reset history
   */
  getResetHistory(userId: string): number[] {
    return this.resetHistory.get(userId) || [];
  }

  /**
   * Allow interest export
   */
  allowInterestExport(userId: string): PrivacySettings | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    settings.interestExportAllowed = true;
    settings.updatedAt = Date.now();

    return settings;
  }

  /**
   * Disallow interest export
   */
  disallowInterestExport(userId: string): PrivacySettings | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    settings.interestExportAllowed = false;
    settings.updatedAt = Date.now();

    return settings;
  }

  /**
   * Get privacy summary
   */
  getPrivacySummary(userId: string): {
    personalizationEnabled: boolean;
    dataCollectionEnabled: boolean;
    interestExportAllowed: boolean;
    lastReset: number | null;
    exportCount: number;
    resetCount: number;
  } | null {
    const settings = this.settings.get(userId);
    if (!settings) return null;

    const exports = this.exports.get(userId) || [];
    const resets = this.resetHistory.get(userId) || [];
    const lastReset = resets.length > 0 ? resets[resets.length - 1] : null;

    return {
      personalizationEnabled: settings.personalizationEnabled,
      dataCollectionEnabled: settings.dataCollectionEnabled,
      interestExportAllowed: settings.interestExportAllowed,
      lastReset,
      exportCount: exports.length,
      resetCount: resets.length,
    };
  }

  /**
   * Delete user data
   */
  deleteUserData(userId: string): boolean {
    this.settings.delete(userId);
    this.exports.delete(userId);
    this.resetHistory.delete(userId);
    return true;
  }

  /**
   * Get all settings
   */
  getAllSettings(): PrivacySettings[] {
    return Array.from(this.settings.values());
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalUsers: number;
    personalizationEnabled: number;
    dataCollectionEnabled: number;
    interestExportAllowed: number;
    totalExports: number;
    totalResets: number;
  } {
    const settings = Array.from(this.settings.values());
    const personalizationEnabled = settings.filter((s) => s.personalizationEnabled).length;
    const dataCollectionEnabled = settings.filter((s) => s.dataCollectionEnabled).length;
    const interestExportAllowed = settings.filter((s) => s.interestExportAllowed).length;

    const totalExports = Array.from(this.exports.values()).reduce((sum, exports) => sum + exports.length, 0);
    const totalResets = Array.from(this.resetHistory.values()).reduce((sum, resets) => sum + resets.length, 0);

    return {
      totalUsers: settings.length,
      personalizationEnabled,
      dataCollectionEnabled,
      interestExportAllowed,
      totalExports,
      totalResets,
    };
  }
}

// Export factory function
export function createPrivacyControlsService(): PrivacyControlsService {
  return new PrivacyControlsService();
}
