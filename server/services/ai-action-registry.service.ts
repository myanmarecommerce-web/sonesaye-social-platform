/**
 * AI Action Registry Service
 * Manages registration and validation of all executable actions
 */

export interface ActionDefinition {
  id: string;
  name: string;
  category: 'social' | 'marketplace' | 'profile' | 'chat' | 'admin';
  description: string;
  requiredPermissions: string[];
  approvalLevel: 1 | 2 | 3;
  isReversible: boolean;
  estimatedDuration: number;
  maxRetries: number;
  timeout: number;
  metadata?: Record<string, any>;
  createdAt: number;
  updatedAt: number;
  status: 'active' | 'deprecated' | 'disabled';
}

export interface ActionStats {
  totalActions: number;
  activeActions: number;
  deprecatedActions: number;
  disabledActions: number;
  byCategory: Record<string, number>;
  byApprovalLevel: Record<number, number>;
}

export class AIActionRegistryService {
  private actions: Map<string, ActionDefinition> = new Map();
  private actionsByCategory: Map<string, Set<string>> = new Map();
  private stats: ActionStats = {
    totalActions: 0,
    activeActions: 0,
    deprecatedActions: 0,
    disabledActions: 0,
    byCategory: {},
    byApprovalLevel: { 1: 0, 2: 0, 3: 0 },
  };

  constructor() {
    this.initializeDefaultActions();
  }

  /**
   * Initialize default actions
   */
  private initializeDefaultActions(): void {
    // Social actions
    this.registerAction({
      id: 'social.create_draft_post',
      name: 'Create Draft Post',
      category: 'social',
      description: 'Create a draft post without publishing',
      requiredPermissions: ['post:create'],
      approvalLevel: 1,
      isReversible: true,
      estimatedDuration: 2000,
      maxRetries: 3,
      timeout: 10000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'social.publish_post',
      name: 'Publish Post',
      category: 'social',
      description: 'Publish a post to the feed',
      requiredPermissions: ['post:create', 'post:publish'],
      approvalLevel: 3,
      isReversible: true,
      estimatedDuration: 3000,
      maxRetries: 3,
      timeout: 10000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'social.save_post',
      name: 'Save Post',
      category: 'social',
      description: 'Save a post for later',
      requiredPermissions: ['post:save'],
      approvalLevel: 1,
      isReversible: true,
      estimatedDuration: 1000,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'social.delete_post',
      name: 'Delete Post',
      category: 'social',
      description: 'Delete an owned post',
      requiredPermissions: ['post:delete'],
      approvalLevel: 3,
      isReversible: false,
      estimatedDuration: 2000,
      maxRetries: 3,
      timeout: 10000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'social.follow_page',
      name: 'Follow Page',
      category: 'social',
      description: 'Follow a page',
      requiredPermissions: ['page:follow'],
      approvalLevel: 2,
      isReversible: true,
      estimatedDuration: 1000,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'social.unfollow_page',
      name: 'Unfollow Page',
      category: 'social',
      description: 'Unfollow a page',
      requiredPermissions: ['page:unfollow'],
      approvalLevel: 1,
      isReversible: true,
      estimatedDuration: 1000,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'social.join_group',
      name: 'Join Group',
      category: 'social',
      description: 'Join a group',
      requiredPermissions: ['group:join'],
      approvalLevel: 2,
      isReversible: true,
      estimatedDuration: 1500,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'social.leave_group',
      name: 'Leave Group',
      category: 'social',
      description: 'Leave a group',
      requiredPermissions: ['group:leave'],
      approvalLevel: 1,
      isReversible: true,
      estimatedDuration: 1000,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Marketplace actions
    this.registerAction({
      id: 'marketplace.search_products',
      name: 'Search Products',
      category: 'marketplace',
      description: 'Search for products in marketplace',
      requiredPermissions: ['marketplace:search'],
      approvalLevel: 1,
      isReversible: true,
      estimatedDuration: 2000,
      maxRetries: 3,
      timeout: 10000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'marketplace.save_product',
      name: 'Save Product',
      category: 'marketplace',
      description: 'Save a product for later',
      requiredPermissions: ['marketplace:save'],
      approvalLevel: 1,
      isReversible: true,
      estimatedDuration: 1000,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'marketplace.add_wishlist',
      name: 'Add to Wishlist',
      category: 'marketplace',
      description: 'Add product to wishlist',
      requiredPermissions: ['marketplace:wishlist'],
      approvalLevel: 1,
      isReversible: true,
      estimatedDuration: 1000,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'marketplace.follow_store',
      name: 'Follow Store',
      category: 'marketplace',
      description: 'Follow a store',
      requiredPermissions: ['store:follow'],
      approvalLevel: 2,
      isReversible: true,
      estimatedDuration: 1000,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Profile actions
    this.registerAction({
      id: 'profile.update_fields',
      name: 'Update Profile Fields',
      category: 'profile',
      description: 'Update profile information',
      requiredPermissions: ['profile:edit'],
      approvalLevel: 3,
      isReversible: true,
      estimatedDuration: 2000,
      maxRetries: 3,
      timeout: 10000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'profile.manage_preferences',
      name: 'Manage Preferences',
      category: 'profile',
      description: 'Manage user preferences',
      requiredPermissions: ['profile:preferences'],
      approvalLevel: 2,
      isReversible: true,
      estimatedDuration: 1500,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'profile.manage_interests',
      name: 'Manage Interests',
      category: 'profile',
      description: 'Manage user interests',
      requiredPermissions: ['profile:interests'],
      approvalLevel: 2,
      isReversible: true,
      estimatedDuration: 1500,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Chat actions
    this.registerAction({
      id: 'chat.create_reminder',
      name: 'Create Reminder',
      category: 'chat',
      description: 'Create a reminder in chat',
      requiredPermissions: ['chat:reminder'],
      approvalLevel: 1,
      isReversible: true,
      estimatedDuration: 1000,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'chat.save_note',
      name: 'Save Note',
      category: 'chat',
      description: 'Save a note from chat',
      requiredPermissions: ['chat:note'],
      approvalLevel: 1,
      isReversible: true,
      estimatedDuration: 1000,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    this.registerAction({
      id: 'chat.organize_conversations',
      name: 'Organize Conversations',
      category: 'chat',
      description: 'Organize chat conversations',
      requiredPermissions: ['chat:organize'],
      approvalLevel: 2,
      isReversible: true,
      estimatedDuration: 1500,
      maxRetries: 3,
      timeout: 5000,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  /**
   * Register a new action
   */
  registerAction(action: ActionDefinition): ActionDefinition {
    if (this.actions.has(action.id)) {
      throw new Error(`Action ${action.id} already registered`);
    }

    this.actions.set(action.id, action);

    // Update category index
    if (!this.actionsByCategory.has(action.category)) {
      this.actionsByCategory.set(action.category, new Set());
    }
    this.actionsByCategory.get(action.category)!.add(action.id);

    // Update stats
    this.updateStats();

    return action;
  }

  /**
   * Get action by ID
   */
  getAction(actionId: string): ActionDefinition | undefined {
    return this.actions.get(actionId);
  }

  /**
   * Validate action definition
   */
  validateAction(action: Partial<ActionDefinition>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!action.id) errors.push('Action ID is required');
    if (!action.name) errors.push('Action name is required');
    if (!action.category) errors.push('Action category is required');
    if (!action.description) errors.push('Action description is required');
    if (!action.requiredPermissions || action.requiredPermissions.length === 0) {
      errors.push('At least one permission is required');
    }
    if (!action.approvalLevel || ![1, 2, 3].includes(action.approvalLevel)) {
      errors.push('Approval level must be 1, 2, or 3');
    }
    if (typeof action.isReversible !== 'boolean') errors.push('isReversible must be boolean');
    if (!action.estimatedDuration || action.estimatedDuration <= 0) {
      errors.push('Estimated duration must be positive');
    }
    if (!action.maxRetries || action.maxRetries < 0) errors.push('Max retries must be non-negative');
    if (!action.timeout || action.timeout <= 0) errors.push('Timeout must be positive');

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * List all registered actions
   */
  listActions(): ActionDefinition[] {
    return Array.from(this.actions.values());
  }

  /**
   * Get actions by category
   */
  getActionsByCategory(category: string): ActionDefinition[] {
    const actionIds = this.actionsByCategory.get(category) || new Set();
    return Array.from(actionIds)
      .map((id) => this.actions.get(id)!)
      .filter((action) => action.status === 'active');
  }

  /**
   * Get action metadata
   */
  getActionMetadata(actionId: string): Record<string, any> | undefined {
    const action = this.actions.get(actionId);
    return action?.metadata;
  }

  /**
   * Update action status
   */
  updateActionStatus(actionId: string, status: 'active' | 'deprecated' | 'disabled'): ActionDefinition | undefined {
    const action = this.actions.get(actionId);
    if (!action) return undefined;

    action.status = status;
    action.updatedAt = Date.now();
    this.updateStats();

    return action;
  }

  /**
   * Get action statistics
   */
  getActionStats(): ActionStats {
    return { ...this.stats };
  }

  /**
   * Update statistics
   */
  private updateStats(): void {
    this.stats = {
      totalActions: this.actions.size,
      activeActions: Array.from(this.actions.values()).filter((a) => a.status === 'active').length,
      deprecatedActions: Array.from(this.actions.values()).filter((a) => a.status === 'deprecated').length,
      disabledActions: Array.from(this.actions.values()).filter((a) => a.status === 'disabled').length,
      byCategory: {},
      byApprovalLevel: { 1: 0, 2: 0, 3: 0 },
    };

    // Count by category
    for (const [category, actionIds] of this.actionsByCategory) {
      this.stats.byCategory[category] = actionIds.size;
    }

    // Count by approval level
    for (const action of this.actions.values()) {
      this.stats.byApprovalLevel[action.approvalLevel]++;
    }
  }

  /**
   * Get actions by approval level
   */
  getActionsByApprovalLevel(level: 1 | 2 | 3): ActionDefinition[] {
    return Array.from(this.actions.values()).filter((a) => a.approvalLevel === level && a.status === 'active');
  }

  /**
   * Search actions
   */
  searchActions(query: string): ActionDefinition[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.actions.values()).filter(
      (a) =>
        a.name.toLowerCase().includes(lowerQuery) ||
        a.description.toLowerCase().includes(lowerQuery) ||
        a.id.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Get reversible actions
   */
  getReversibleActions(): ActionDefinition[] {
    return Array.from(this.actions.values()).filter((a) => a.isReversible && a.status === 'active');
  }

  /**
   * Get irreversible actions
   */
  getIrreversibleActions(): ActionDefinition[] {
    return Array.from(this.actions.values()).filter((a) => !a.isReversible && a.status === 'active');
  }

  /**
   * Reset registry (for testing)
   */
  reset(): void {
    this.actions.clear();
    this.actionsByCategory.clear();
    this.stats = {
      totalActions: 0,
      activeActions: 0,
      deprecatedActions: 0,
      disabledActions: 0,
      byCategory: {},
      byApprovalLevel: { 1: 0, 2: 0, 3: 0 },
    };
    this.initializeDefaultActions();
  }
}
