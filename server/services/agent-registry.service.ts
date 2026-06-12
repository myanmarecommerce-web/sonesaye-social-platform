/**
 * Agent Registry Service
 * Manages registration, discovery, and lifecycle of AI agents
 */

export interface Agent {
  id: string;
  name: string;
  description: string;
  tier: 1 | 2 | 3;
  status: 'active' | 'inactive' | 'maintenance' | 'deprecated';
  capabilities: string[];
  requiredPermissions: string[];
  maxConcurrentTasks: number;
  currentTasks: number;
  successRate: number;
  averageResponseTime: number;
  createdAt: number;
  updatedAt: number;
  lastHealthCheck?: number;
  metadata?: Record<string, any>;
}

export interface AgentStats {
  totalAgents: number;
  activeAgents: number;
  inactiveAgents: number;
  maintenanceAgents: number;
  deprecatedAgents: number;
  byTier: Record<number, number>;
  byCapability: Record<string, number>;
}

export class AgentRegistryService {
  private agents: Map<string, Agent> = new Map();
  private agentsByTier: Map<number, Set<string>> = new Map([
    [1, new Set()],
    [2, new Set()],
    [3, new Set()],
  ]);
  private agentsByCapability: Map<string, Set<string>> = new Map();
  private agentHistory: Agent[] = [];

  constructor() {
    this.initializeDefaultAgents();
  }

  /**
   * Initialize default agents
   */
  private initializeDefaultAgents(): void {
    const defaultAgents: Agent[] = [
      {
        id: 'marketplace-agent',
        name: 'Marketplace Agent',
        description: 'Handles product discovery, recommendations, and marketplace analytics',
        tier: 2,
        status: 'active',
        capabilities: ['product_discovery', 'product_recommendation', 'store_recommendation', 'marketplace_analytics'],
        requiredPermissions: ['marketplace:read', 'marketplace:search'],
        maxConcurrentTasks: 10,
        currentTasks: 0,
        successRate: 98.5,
        averageResponseTime: 250,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: 'social-agent',
        name: 'Social Agent',
        description: 'Handles feed recommendations, group discovery, and social insights',
        tier: 2,
        status: 'active',
        capabilities: ['feed_recommendation', 'group_discovery', 'page_recommendation', 'social_insights'],
        requiredPermissions: ['social:read', 'social:search'],
        maxConcurrentTasks: 10,
        currentTasks: 0,
        successRate: 97.8,
        averageResponseTime: 300,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: 'arts-culture-agent',
        name: 'Arts & Culture Agent',
        description: 'Handles artist discovery, creative recommendations, and cultural insights',
        tier: 2,
        status: 'active',
        capabilities: ['artist_discovery', 'creative_recommendation', 'arts_search', 'cultural_insights'],
        requiredPermissions: ['arts:read', 'arts:search'],
        maxConcurrentTasks: 8,
        currentTasks: 0,
        successRate: 96.2,
        averageResponseTime: 350,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: 'business-agent',
        name: 'Business Agent',
        description: 'Handles CRM, inventory, reporting, and analytics',
        tier: 3,
        status: 'active',
        capabilities: ['crm_management', 'inventory_management', 'reporting', 'analytics'],
        requiredPermissions: ['business:read', 'business:write'],
        maxConcurrentTasks: 5,
        currentTasks: 0,
        successRate: 99.1,
        averageResponseTime: 400,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: 'knowledge-agent',
        name: 'Knowledge Agent',
        description: 'Handles knowledge synthesis, research, and reasoning support',
        tier: 1,
        status: 'active',
        capabilities: ['knowledge_synthesis', 'research', 'reasoning_support'],
        requiredPermissions: ['knowledge:read'],
        maxConcurrentTasks: 15,
        currentTasks: 0,
        successRate: 95.7,
        averageResponseTime: 500,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: 'platform-help-agent',
        name: 'Platform Help Agent',
        description: 'Handles user assistance, tutorials, and platform guidance',
        tier: 1,
        status: 'active',
        capabilities: ['user_assistance', 'tutorials', 'platform_guidance'],
        requiredPermissions: ['help:read'],
        maxConcurrentTasks: 20,
        currentTasks: 0,
        successRate: 94.3,
        averageResponseTime: 200,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];

    for (const agent of defaultAgents) {
      this.registerAgent(agent);
    }
  }

  /**
   * Register new agent
   */
  registerAgent(agent: Agent): Agent {
    this.agents.set(agent.id, agent);

    // Add to tier map
    const tierSet = this.agentsByTier.get(agent.tier);
    if (tierSet) {
      tierSet.add(agent.id);
    }

    // Add to capability map
    for (const capability of agent.capabilities) {
      if (!this.agentsByCapability.has(capability)) {
        this.agentsByCapability.set(capability, new Set());
      }
      this.agentsByCapability.get(capability)!.add(agent.id);
    }

    this.agentHistory.push({ ...agent });

    return agent;
  }

  /**
   * Get agent by ID
   */
  getAgent(agentId: string): Agent | undefined {
    return this.agents.get(agentId);
  }

  /**
   * List all agents
   */
  listAgents(): Agent[] {
    return Array.from(this.agents.values());
  }

  /**
   * Unregister agent
   */
  unregisterAgent(agentId: string): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;

    // Remove from tier map
    const tierSet = this.agentsByTier.get(agent.tier);
    if (tierSet) {
      tierSet.delete(agentId);
    }

    // Remove from capability map
    for (const capability of agent.capabilities) {
      const capSet = this.agentsByCapability.get(capability);
      if (capSet) {
        capSet.delete(agentId);
      }
    }

    this.agents.delete(agentId);

    return true;
  }

  /**
   * Update agent status
   */
  updateAgentStatus(agentId: string, status: Agent['status']): Agent | undefined {
    const agent = this.agents.get(agentId);
    if (!agent) return undefined;

    agent.status = status;
    agent.updatedAt = Date.now();

    return agent;
  }

  /**
   * Get agents by tier
   */
  getAgentsByTier(tier: 1 | 2 | 3): Agent[] {
    const agentIds = this.agentsByTier.get(tier) || new Set();
    return Array.from(agentIds)
      .map((id) => this.agents.get(id))
      .filter((agent): agent is Agent => agent !== undefined);
  }

  /**
   * Get agents by capability
   */
  getAgentsByCapability(capability: string): Agent[] {
    const agentIds = this.agentsByCapability.get(capability) || new Set();
    return Array.from(agentIds)
      .map((id) => this.agents.get(id))
      .filter((agent): agent is Agent => agent !== undefined);
  }

  /**
   * Get agents by status
   */
  getAgentsByStatus(status: Agent['status']): Agent[] {
    return Array.from(this.agents.values()).filter((agent) => agent.status === status);
  }

  /**
   * Update agent metrics
   */
  updateAgentMetrics(
    agentId: string,
    successRate: number,
    averageResponseTime: number,
    currentTasks: number
  ): Agent | undefined {
    const agent = this.agents.get(agentId);
    if (!agent) return undefined;

    agent.successRate = successRate;
    agent.averageResponseTime = averageResponseTime;
    agent.currentTasks = currentTasks;
    agent.updatedAt = Date.now();

    return agent;
  }

  /**
   * Get registry statistics
   */
  getRegistryStats(): AgentStats {
    const activeAgents = this.getAgentsByStatus('active').length;
    const inactiveAgents = this.getAgentsByStatus('inactive').length;
    const maintenanceAgents = this.getAgentsByStatus('maintenance').length;
    const deprecatedAgents = this.getAgentsByStatus('deprecated').length;

    const byTier: Record<number, number> = {
      1: this.agentsByTier.get(1)?.size || 0,
      2: this.agentsByTier.get(2)?.size || 0,
      3: this.agentsByTier.get(3)?.size || 0,
    };

    const byCapability: Record<string, number> = {};
    for (const [capability, agents] of this.agentsByCapability) {
      byCapability[capability] = agents.size;
    }

    return {
      totalAgents: this.agents.size,
      activeAgents,
      inactiveAgents,
      maintenanceAgents,
      deprecatedAgents,
      byTier,
      byCapability,
    };
  }

  /**
   * Validate agent
   */
  validateAgent(agentId: string): { valid: boolean; errors: string[] } {
    const agent = this.agents.get(agentId);
    if (!agent) {
      return { valid: false, errors: ['Agent not found'] };
    }

    const errors: string[] = [];

    if (!agent.id || agent.id.trim() === '') {
      errors.push('Agent ID is required');
    }

    if (!agent.name || agent.name.trim() === '') {
      errors.push('Agent name is required');
    }

    if (![1, 2, 3].includes(agent.tier)) {
      errors.push('Agent tier must be 1, 2, or 3');
    }

    if (!['active', 'inactive', 'maintenance', 'deprecated'].includes(agent.status)) {
      errors.push('Invalid agent status');
    }

    if (agent.capabilities.length === 0) {
      errors.push('Agent must have at least one capability');
    }

    if (agent.maxConcurrentTasks < 1) {
      errors.push('Max concurrent tasks must be at least 1');
    }

    if (agent.successRate < 0 || agent.successRate > 100) {
      errors.push('Success rate must be between 0 and 100');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get agent health
   */
  getAgentHealth(agentId: string): { healthy: boolean; issues: string[] } {
    const agent = this.agents.get(agentId);
    if (!agent) {
      return { healthy: false, issues: ['Agent not found'] };
    }

    const issues: string[] = [];

    if (agent.status !== 'active') {
      issues.push(`Agent status is ${agent.status}`);
    }

    if (agent.successRate < 90) {
      issues.push(`Low success rate: ${agent.successRate}%`);
    }

    if (agent.averageResponseTime > 5000) {
      issues.push(`High response time: ${agent.averageResponseTime}ms`);
    }

    if (agent.currentTasks >= agent.maxConcurrentTasks) {
      issues.push('Agent at maximum capacity');
    }

    const now = Date.now();
    if (agent.lastHealthCheck && now - agent.lastHealthCheck > 300000) {
      // 5 minutes
      issues.push('Health check stale');
    }

    return {
      healthy: issues.length === 0,
      issues,
    };
  }

  /**
   * Update health check timestamp
   */
  updateHealthCheck(agentId: string): Agent | undefined {
    const agent = this.agents.get(agentId);
    if (!agent) return undefined;

    agent.lastHealthCheck = Date.now();

    return agent;
  }

  /**
   * Get agent metadata
   */
  getAgentMetadata(agentId: string): Record<string, any> | undefined {
    const agent = this.agents.get(agentId);
    return agent?.metadata;
  }

  /**
   * Update agent metadata
   */
  updateAgentMetadata(agentId: string, metadata: Record<string, any>): Agent | undefined {
    const agent = this.agents.get(agentId);
    if (!agent) return undefined;

    agent.metadata = { ...agent.metadata, ...metadata };
    agent.updatedAt = Date.now();

    return agent;
  }

  /**
   * Get registry history
   */
  getRegistryHistory(limit: number = 100): Agent[] {
    return this.agentHistory.slice(-limit);
  }

  /**
   * Search agents
   */
  searchAgents(query: string): Agent[] {
    const lowerQuery = query.toLowerCase();

    return Array.from(this.agents.values()).filter(
      (agent) =>
        agent.id.toLowerCase().includes(lowerQuery) ||
        agent.name.toLowerCase().includes(lowerQuery) ||
        agent.description.toLowerCase().includes(lowerQuery) ||
        agent.capabilities.some((cap) => cap.toLowerCase().includes(lowerQuery))
    );
  }

  /**
   * Reset registry (for testing)
   */
  reset(): void {
    this.agents.clear();
    this.agentsByTier.clear();
    this.agentsByCapability.clear();
    this.agentHistory = [];
    this.agentsByTier.set(1, new Set());
    this.agentsByTier.set(2, new Set());
    this.agentsByTier.set(3, new Set());
    this.initializeDefaultAgents();
  }
}
