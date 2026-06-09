/**
 * System AI Account Service
 * Manages the permanent SYSTEM_AI assistant account
 */

export interface SystemAIAccount {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  bio: string;
  isSystemAccount: boolean;
  isVerified: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface SystemAIMetrics {
  activeUsers: number;
  dailyConversations: number;
  recommendationsGenerated: number;
  searchRequests: number;
  helpRequests: number;
  averageLatency: number;
  averageAccuracy: number;
  satisfactionScore: number;
  timestamp: number;
}

export interface SystemAIConfig {
  enabled: boolean;
  autoProvision: boolean;
  sendWelcomeMessage: boolean;
  maxConcurrentConversations: number;
  conversationTimeout: number;
  memoryRetentionDays: number;
}

export interface PresenceStatus {
  status: 'online' | 'offline' | 'idle';
  lastSeen: number;
  isActive: boolean;
}

export class SystemAIAccountService {
  private systemAccount: SystemAIAccount | null = null;
  private metrics: SystemAIMetrics = {
    activeUsers: 0,
    dailyConversations: 0,
    recommendationsGenerated: 0,
    searchRequests: 0,
    helpRequests: 0,
    averageLatency: 0,
    averageAccuracy: 0,
    satisfactionScore: 0,
    timestamp: Date.now(),
  };
  private config: SystemAIConfig = {
    enabled: true,
    autoProvision: true,
    sendWelcomeMessage: true,
    maxConcurrentConversations: 1000,
    conversationTimeout: 3600000, // 1 hour
    memoryRetentionDays: 30,
  };
  private presenceStatus: PresenceStatus = {
    status: 'online',
    lastSeen: Date.now(),
    isActive: true,
  };
  private conversationCount: number = 0;
  private userCount: number = 0;

  /**
   * Create or initialize the SYSTEM_AI account
   */
  createSystemAccount(): SystemAIAccount {
    const account: SystemAIAccount = {
      id: 'system-ai-001',
      username: 'SYSTEM_AI',
      displayName: 'Ask Sonesaye',
      avatar: '/manus-storage/system-ai-avatar.png',
      bio: 'Your personal AI assistant for search, discovery, recommendations, and platform help.',
      isSystemAccount: true,
      isVerified: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.systemAccount = account;
    this.presenceStatus.status = 'online';
    this.presenceStatus.lastSeen = Date.now();
    this.presenceStatus.isActive = true;

    return account;
  }

  /**
   * Ensure SYSTEM_AI is available globally
   */
  ensureAvailability(): boolean {
    if (!this.systemAccount) {
      this.createSystemAccount();
    }

    if (!this.config.enabled) {
      this.config.enabled = true;
    }

    this.presenceStatus.status = 'online';
    this.presenceStatus.isActive = true;
    this.presenceStatus.lastSeen = Date.now();

    return this.systemAccount !== null && this.config.enabled;
  }

  /**
   * Get SYSTEM_AI profile information
   */
  getSystemProfile(): SystemAIAccount | null {
    if (!this.systemAccount) {
      return this.createSystemAccount();
    }
    return { ...this.systemAccount };
  }

  /**
   * Update SYSTEM_AI presence status
   */
  updatePresence(status: 'online' | 'offline' | 'idle'): PresenceStatus {
    this.presenceStatus.status = status;
    this.presenceStatus.lastSeen = Date.now();
    this.presenceStatus.isActive = status === 'online';

    return { ...this.presenceStatus };
  }

  /**
   * Get current presence status
   */
  getPresenceStatus(): PresenceStatus {
    return { ...this.presenceStatus };
  }

  /**
   * Record a new conversation
   */
  recordConversation(userId: string): void {
    this.conversationCount++;
    this.metrics.dailyConversations++;

    // Update active users (simplified)
    if (userId && !this.metrics.activeUsers) {
      this.metrics.activeUsers = 1;
    }
  }

  /**
   * Record a search request
   */
  recordSearchRequest(): void {
    this.metrics.searchRequests++;
  }

  /**
   * Record a help request
   */
  recordHelpRequest(): void {
    this.metrics.helpRequests++;
  }

  /**
   * Record a recommendation
   */
  recordRecommendation(): void {
    this.metrics.recommendationsGenerated++;
  }

  /**
   * Update latency metric
   */
  updateLatency(latencyMs: number): void {
    const currentTotal = this.metrics.averageLatency * (this.conversationCount - 1);
    this.metrics.averageLatency = (currentTotal + latencyMs) / this.conversationCount;
  }

  /**
   * Update accuracy metric
   */
  updateAccuracy(accuracy: number): void {
    const totalAccuracy = this.metrics.averageAccuracy * (this.conversationCount - 1);
    this.metrics.averageAccuracy = (totalAccuracy + accuracy) / this.conversationCount;
  }

  /**
   * Update satisfaction score
   */
  updateSatisfaction(score: number): void {
    const totalScore = this.metrics.satisfactionScore * (this.conversationCount - 1);
    this.metrics.satisfactionScore = (totalScore + score) / this.conversationCount;
  }

  /**
   * Get current metrics
   */
  getMetrics(): SystemAIMetrics {
    return {
      ...this.metrics,
      timestamp: Date.now(),
    };
  }

  /**
   * Reset daily metrics
   */
  resetDailyMetrics(): void {
    this.metrics.dailyConversations = 0;
    this.metrics.searchRequests = 0;
    this.metrics.helpRequests = 0;
    this.metrics.recommendationsGenerated = 0;
  }

  /**
   * Get configuration
   */
  getConfig(): SystemAIConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(updates: Partial<SystemAIConfig>): SystemAIConfig {
    this.config = { ...this.config, ...updates };
    return { ...this.config };
  }

  /**
   * Enable SYSTEM_AI
   */
  enable(): boolean {
    this.config.enabled = true;
    this.presenceStatus.status = 'online';
    return true;
  }

  /**
   * Disable SYSTEM_AI
   */
  disable(): boolean {
    this.config.enabled = false;
    this.presenceStatus.status = 'offline';
    return true;
  }

  /**
   * Check if SYSTEM_AI is enabled
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Get total conversation count
   */
  getConversationCount(): number {
    return this.conversationCount;
  }

  /**
   * Get total user count
   */
  getUserCount(): number {
    return this.userCount;
  }

  /**
   * Increment user count
   */
  incrementUserCount(): void {
    this.userCount++;
    this.metrics.activeUsers = this.userCount;
  }

  /**
   * Reset all metrics and state
   */
  reset(): void {
    this.systemAccount = null;
    this.conversationCount = 0;
    this.userCount = 0;
    this.metrics = {
      activeUsers: 0,
      dailyConversations: 0,
      recommendationsGenerated: 0,
      searchRequests: 0,
      helpRequests: 0,
      averageLatency: 0,
      averageAccuracy: 0,
      satisfactionScore: 0,
      timestamp: Date.now(),
    };
    this.presenceStatus = {
      status: 'offline',
      lastSeen: Date.now(),
      isActive: false,
    };
  }

  /**
   * Get system health status
   */
  getHealthStatus(): {
    isHealthy: boolean;
    isEnabled: boolean;
    isOnline: boolean;
    conversationCount: number;
    userCount: number;
    averageLatency: number;
  } {
    return {
      isHealthy: this.config.enabled && this.presenceStatus.isActive,
      isEnabled: this.config.enabled,
      isOnline: this.presenceStatus.status === 'online',
      conversationCount: this.conversationCount,
      userCount: this.userCount,
      averageLatency: this.metrics.averageLatency,
    };
  }

  /**
   * Get summary statistics
   */
  getSummaryStats(): {
    totalConversations: number;
    totalUsers: number;
    totalSearchRequests: number;
    totalHelpRequests: number;
    totalRecommendations: number;
    averageLatency: number;
    averageAccuracy: number;
    satisfactionScore: number;
  } {
    return {
      totalConversations: this.conversationCount,
      totalUsers: this.userCount,
      totalSearchRequests: this.metrics.searchRequests,
      totalHelpRequests: this.metrics.helpRequests,
      totalRecommendations: this.metrics.recommendationsGenerated,
      averageLatency: this.metrics.averageLatency,
      averageAccuracy: this.metrics.averageAccuracy,
      satisfactionScore: this.metrics.satisfactionScore,
    };
  }
}
