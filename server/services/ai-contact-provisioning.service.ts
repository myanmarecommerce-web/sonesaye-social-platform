/**
 * AI Contact Provisioning Service
 * Automatically provisions SYSTEM_AI contact for users
 */

export interface ProvisioningStatus {
  userId: string;
  isProvisioned: boolean;
  provisionedAt?: number;
  status: 'pending' | 'provisioned' | 'failed' | 'repaired';
  lastChecked: number;
  errorMessage?: string;
}

export interface AIContact {
  userId: string;
  contactId: string;
  contactName: string;
  isSystemContact: boolean;
  isPinned: boolean;
  createdAt: number;
  lastInteraction?: number;
}

export interface ProvisioningLog {
  id: string;
  userId: string;
  action: 'provision' | 'verify' | 'repair' | 'deprovision';
  status: 'success' | 'failed';
  timestamp: number;
  details: string;
}

export class AIContactProvisioningService {
  private provisioningStatus: Map<string, ProvisioningStatus> = new Map();
  private aiContacts: Map<string, AIContact> = new Map();
  private provisioningLogs: ProvisioningLog[] = [];
  private logIdCounter: number = 0;
  private maxRetries: number = 3;
  private retryDelayMs: number = 1000;

  /**
   * Provision SYSTEM_AI for a new user
   */
  async provisionForUser(userId: string): Promise<ProvisioningStatus> {
    try {
      // Check if already provisioned
      const existing = this.provisioningStatus.get(userId);
      if (existing && existing.isProvisioned) {
        return existing;
      }

      // Create provisioning status
      const status: ProvisioningStatus = {
        userId,
        isProvisioned: false,
        status: 'pending',
        lastChecked: Date.now(),
      };

      this.provisioningStatus.set(userId, status);

      // Create AI contact
      const contactId = `system-ai-${userId}`;
      const aiContact: AIContact = {
        userId,
        contactId,
        contactName: 'Ask Sonesaye',
        isSystemContact: true,
        isPinned: true,
        createdAt: Date.now(),
      };

      this.aiContacts.set(`${userId}-${contactId}`, aiContact);

      // Mark as provisioned
      status.isProvisioned = true;
      status.status = 'provisioned';
      status.provisionedAt = Date.now();

      // Log the action
      this.logProvisioningAction(userId, 'provision', 'success', 'SYSTEM_AI provisioned successfully');

      return status;
    } catch (error) {
      const status: ProvisioningStatus = {
        userId,
        isProvisioned: false,
        status: 'failed',
        lastChecked: Date.now(),
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };

      this.provisioningStatus.set(userId, status);
      this.logProvisioningAction(userId, 'provision', 'failed', error instanceof Error ? error.message : 'Unknown error');

      return status;
    }
  }

  /**
   * Verify provisioning status
   */
  verifyProvisioning(userId: string): ProvisioningStatus {
    const status = this.provisioningStatus.get(userId);

    if (!status) {
      const newStatus: ProvisioningStatus = {
        userId,
        isProvisioned: false,
        status: 'pending',
        lastChecked: Date.now(),
      };

      this.provisioningStatus.set(userId, newStatus);
      this.logProvisioningAction(userId, 'verify', 'failed', 'User not provisioned');

      return newStatus;
    }

    status.lastChecked = Date.now();

    // Check if AI contact exists
    const contactKey = `${userId}-system-ai-${userId}`;
    const hasContact = this.aiContacts.has(contactKey);

    if (status.isProvisioned && !hasContact) {
      status.isProvisioned = false;
      status.status = 'failed';
      status.errorMessage = 'AI contact not found';
      this.logProvisioningAction(userId, 'verify', 'failed', 'AI contact missing');
    } else if (status.isProvisioned && hasContact) {
      this.logProvisioningAction(userId, 'verify', 'success', 'Provisioning verified');
    }

    return { ...status };
  }

  /**
   * Repair provisioning
   */
  async repairProvisioning(userId: string): Promise<ProvisioningStatus> {
    try {
      // Get current status
      let status = this.provisioningStatus.get(userId);

      if (!status) {
        // If no status exists, provision from scratch
        return this.provisionForUser(userId);
      }

      // Attempt to repair
      const contactKey = `${userId}-system-ai-${userId}`;

      // Recreate AI contact if missing
      if (!this.aiContacts.has(contactKey)) {
        const aiContact: AIContact = {
          userId,
          contactId: `system-ai-${userId}`,
          contactName: 'Ask Sonesaye',
          isSystemContact: true,
          isPinned: true,
          createdAt: Date.now(),
        };

        this.aiContacts.set(contactKey, aiContact);
      }

      // Update status
      status.isProvisioned = true;
      status.status = 'repaired';
      status.lastChecked = Date.now();
      status.errorMessage = undefined;

      this.provisioningStatus.set(userId, status);
      this.logProvisioningAction(userId, 'repair', 'success', 'Provisioning repaired');

      return { ...status };
    } catch (error) {
      const status: ProvisioningStatus = {
        userId,
        isProvisioned: false,
        status: 'failed',
        lastChecked: Date.now(),
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };

      this.provisioningStatus.set(userId, status);
      this.logProvisioningAction(userId, 'repair', 'failed', error instanceof Error ? error.message : 'Unknown error');

      return status;
    }
  }

  /**
   * Deprovision SYSTEM_AI for a user
   */
  async deprovisionForUser(userId: string): Promise<boolean> {
    try {
      const contactKey = `${userId}-system-ai-${userId}`;
      this.aiContacts.delete(contactKey);

      const status = this.provisioningStatus.get(userId);
      if (status) {
        status.isProvisioned = false;
        status.status = 'pending';
      }

      this.logProvisioningAction(userId, 'deprovision', 'success', 'SYSTEM_AI deprovisioned');

      return true;
    } catch (error) {
      this.logProvisioningAction(
        userId,
        'deprovision',
        'failed',
        error instanceof Error ? error.message : 'Unknown error'
      );

      return false;
    }
  }

  /**
   * Get provisioning status for a user
   */
  getProvisioningStatus(userId: string): ProvisioningStatus {
    return this.verifyProvisioning(userId);
  }

  /**
   * Get AI contact for user
   */
  getAIContact(userId: string): AIContact | undefined {
    const contactKey = `${userId}-system-ai-${userId}`;
    return this.aiContacts.get(contactKey);
  }

  /**
   * Update AI contact last interaction
   */
  updateLastInteraction(userId: string): AIContact | undefined {
    const contactKey = `${userId}-system-ai-${userId}`;
    const contact = this.aiContacts.get(contactKey);

    if (contact) {
      contact.lastInteraction = Date.now();
    }

    return contact;
  }

  /**
   * Pin/Unpin AI contact
   */
  setPinned(userId: string, isPinned: boolean): AIContact | undefined {
    const contactKey = `${userId}-system-ai-${userId}`;
    const contact = this.aiContacts.get(contactKey);

    if (contact) {
      contact.isPinned = isPinned;
    }

    return contact;
  }

  /**
   * Get all provisioned users
   */
  getProvisionedUsers(): string[] {
    const provisioned: string[] = [];

    for (const [userId, status] of this.provisioningStatus) {
      if (status.isProvisioned) {
        provisioned.push(userId);
      }
    }

    return provisioned;
  }

  /**
   * Get provisioning statistics
   */
  getProvisioningStats(): {
    totalUsers: number;
    provisionedUsers: number;
    failedProvisioning: number;
    pendingProvisioning: number;
    successRate: number;
  } {
    let totalUsers = 0;
    let provisionedUsers = 0;
    let failedProvisioning = 0;
    let pendingProvisioning = 0;

    for (const [, status] of this.provisioningStatus) {
      totalUsers++;

      if (status.isProvisioned) {
        provisionedUsers++;
      } else if (status.status === 'failed') {
        failedProvisioning++;
      } else if (status.status === 'pending') {
        pendingProvisioning++;
      }
    }

    const successRate = totalUsers > 0 ? (provisionedUsers / totalUsers) * 100 : 0;

    return {
      totalUsers,
      provisionedUsers,
      failedProvisioning,
      pendingProvisioning,
      successRate,
    };
  }

  /**
   * Log provisioning action
   */
  private logProvisioningAction(userId: string, action: string, status: string, details: string): void {
    const log: ProvisioningLog = {
      id: `log-${++this.logIdCounter}`,
      userId,
      action: action as any,
      status: status as any,
      timestamp: Date.now(),
      details,
    };

    this.provisioningLogs.push(log);

    // Keep only last 10000 logs
    if (this.provisioningLogs.length > 10000) {
      this.provisioningLogs.shift();
    }
  }

  /**
   * Get provisioning logs for a user
   */
  getProvisioningLogs(userId: string, limit: number = 50): ProvisioningLog[] {
    return this.provisioningLogs
      .filter((log) => log.userId === userId)
      .slice(-limit);
  }

  /**
   * Get all provisioning logs
   */
  getAllProvisioningLogs(limit: number = 100): ProvisioningLog[] {
    return this.provisioningLogs.slice(-limit);
  }

  /**
   * Batch provision users
   */
  async batchProvision(userIds: string[]): Promise<ProvisioningStatus[]> {
    const results: ProvisioningStatus[] = [];

    for (const userId of userIds) {
      try {
        const status = await this.provisionForUser(userId);
        results.push(status);
      } catch (error) {
        results.push({
          userId,
          isProvisioned: false,
          status: 'failed',
          lastChecked: Date.now(),
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return results;
  }

  /**
   * Reset all provisioning
   */
  reset(): void {
    this.provisioningStatus.clear();
    this.aiContacts.clear();
    this.provisioningLogs = [];
    this.logIdCounter = 0;
  }
}
