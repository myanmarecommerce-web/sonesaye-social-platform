/**
 * Capability Registry Service
 * Manages registration and discovery of AI capabilities
 */

export interface Capability {
  id: string;
  name: string;
  description: string;
  category: string;
  version: string;
  enabled: boolean;
  priority: number;
  dependencies: string[];
  metadata: Record<string, any>;
  createdAt: number;
  updatedAt: number;
}

export interface CapabilityQuery {
  category?: string;
  enabled?: boolean;
  search?: string;
}

export function createCapabilityRegistryService() {
  const capabilities = new Map<string, Capability>();
  const categoryIndex = new Map<string, Set<string>>();

  /**
   * Register a new capability
   */
  function registerCapability(
    id: string,
    name: string,
    description: string,
    category: string,
    options?: {
      version?: string;
      enabled?: boolean;
      priority?: number;
      dependencies?: string[];
      metadata?: Record<string, any>;
    }
  ): Capability {
    const capability: Capability = {
      id,
      name,
      description,
      category,
      version: options?.version || "1.0.0",
      enabled: options?.enabled !== false,
      priority: options?.priority || 50,
      dependencies: options?.dependencies || [],
      metadata: options?.metadata || {},
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    capabilities.set(id, capability);

    // Update category index
    if (!categoryIndex.has(category)) {
      categoryIndex.set(category, new Set());
    }
    categoryIndex.get(category)!.add(id);

    return capability;
  }

  /**
   * Get a capability by ID
   */
  function getCapability(id: string): Capability | undefined {
    return capabilities.get(id);
  }

  /**
   * Get all capabilities
   */
  function getAllCapabilities(): Capability[] {
    return Array.from(capabilities.values());
  }

  /**
   * Query capabilities
   */
  function queryCapabilities(query: CapabilityQuery): Capability[] {
    let results = Array.from(capabilities.values());

    // Filter by category
    if (query.category) {
      results = results.filter((cap) => cap.category === query.category);
    }

    // Filter by enabled status
    if (query.enabled !== undefined) {
      results = results.filter((cap) => cap.enabled === query.enabled);
    }

    // Filter by search term
    if (query.search) {
      const searchLower = query.search.toLowerCase();
      results = results.filter(
        (cap) =>
          cap.name.toLowerCase().includes(searchLower) ||
          cap.description.toLowerCase().includes(searchLower) ||
          cap.id.toLowerCase().includes(searchLower)
      );
    }

    // Sort by priority (higher first)
    return results.sort((a, b) => b.priority - a.priority);
  }

  /**
   * Get capabilities by category
   */
  function getByCategory(category: string): Capability[] {
    const ids = categoryIndex.get(category);
    if (!ids) return [];

    return Array.from(ids)
      .map((id) => capabilities.get(id)!)
      .sort((a, b) => b.priority - a.priority);
  }

  /**
   * Update capability
   */
  function updateCapability(id: string, updates: Partial<Capability>): Capability | undefined {
    const capability = capabilities.get(id);
    if (!capability) return undefined;

    const updated: Capability = {
      ...capability,
      ...updates,
      id: capability.id, // Prevent ID change
      category: capability.category, // Prevent category change
      createdAt: capability.createdAt, // Prevent creation time change
      updatedAt: Date.now(),
    };

    capabilities.set(id, updated);
    return updated;
  }

  /**
   * Enable a capability
   */
  function enableCapability(id: string): Capability | undefined {
    return updateCapability(id, { enabled: true });
  }

  /**
   * Disable a capability
   */
  function disableCapability(id: string): Capability | undefined {
    return updateCapability(id, { enabled: false });
  }

  /**
   * Remove a capability
   */
  function removeCapability(id: string): boolean {
    const capability = capabilities.get(id);
    if (!capability) return false;

    capabilities.delete(id);

    // Update category index
    const categorySet = categoryIndex.get(capability.category);
    if (categorySet) {
      categorySet.delete(id);
      if (categorySet.size === 0) {
        categoryIndex.delete(capability.category);
      }
    }

    return true;
  }

  /**
   * Discover capabilities for a domain
   */
  function discoverCapabilities(domain: string): Capability[] {
    const domainLower = domain.toLowerCase();

    return queryCapabilities({
      search: domainLower,
      enabled: true,
    });
  }

  /**
   * Get capability dependencies
   */
  function getDependencies(id: string): Capability[] {
    const capability = capabilities.get(id);
    if (!capability) return [];

    return capability.dependencies
      .map((depId) => capabilities.get(depId))
      .filter((cap) => cap !== undefined) as Capability[];
  }

  /**
   * Check if capability has all dependencies
   */
  function hasDependencies(id: string): boolean {
    const capability = capabilities.get(id);
    if (!capability) return false;

    return capability.dependencies.every((depId) => capabilities.has(depId));
  }

  /**
   * Get capability statistics
   */
  function getStatistics(): {
    total: number;
    enabled: number;
    disabled: number;
    byCategory: Record<string, number>;
  } {
    const stats = {
      total: capabilities.size,
      enabled: 0,
      disabled: 0,
      byCategory: {} as Record<string, number>,
    };

    capabilities.forEach((cap) => {
      if (cap.enabled) {
        stats.enabled++;
      } else {
        stats.disabled++;
      }

      stats.byCategory[cap.category] = (stats.byCategory[cap.category] || 0) + 1;
    });

    return stats;
  }

  /**
   * Initialize default capabilities
   */
  function initializeDefaults(): void {
    // Search capabilities
    registerCapability("search", "Search", "Search across platform content", "search", {
      priority: 100,
      metadata: { domains: ["posts", "marketplace", "pages", "groups", "videos", "arts_culture"] },
    });

    registerCapability(
      "search_index",
      "Search Index",
      "Unified search index infrastructure",
      "search",
      { priority: 95, dependencies: ["search"] }
    );

    // Discovery capabilities
    registerCapability(
      "discovery",
      "Discovery",
      "Content discovery and exploration",
      "discovery",
      { priority: 90 }
    );

    registerCapability(
      "arts_culture",
      "Arts & Culture Discovery",
      "Arts and culture content discovery",
      "discovery",
      { priority: 85, dependencies: ["discovery"] }
    );

    // Personalization capabilities
    registerCapability(
      "personalization",
      "Personalization",
      "User-specific personalization",
      "personalization",
      { priority: 80 }
    );

    registerCapability(
      "recommendations",
      "Recommendations",
      "Content recommendations",
      "personalization",
      { priority: 75, dependencies: ["personalization"] }
    );

    // Memory capabilities
    registerCapability("memory", "Memory", "User memory and context", "memory", {
      priority: 70,
    });

    registerCapability("context", "Context", "Conversation context management", "memory", {
      priority: 65,
      dependencies: ["memory"],
    });

    // Reasoning capabilities
    registerCapability("reasoning", "Reasoning", "Multi-step reasoning", "reasoning", {
      priority: 85,
    });

    registerCapability(
      "knowledge",
      "Knowledge",
      "Knowledge orchestration and synthesis",
      "reasoning",
      { priority: 80, dependencies: ["reasoning"] }
    );

    // Social capabilities
    registerCapability("posts", "Posts", "Post search and discovery", "social", {
      priority: 70,
    });

    registerCapability("profiles", "Profiles", "User profile discovery", "social", {
      priority: 65,
    });

    registerCapability("pages", "Pages", "Page discovery", "social", {
      priority: 60,
    });

    registerCapability("groups", "Groups", "Group discovery", "social", {
      priority: 60,
    });

    // Marketplace capabilities
    registerCapability("marketplace", "Marketplace", "Marketplace search", "marketplace", {
      priority: 75,
    });

    registerCapability("products", "Products", "Product discovery", "marketplace", {
      priority: 70,
      dependencies: ["marketplace"],
    });

    registerCapability("stores", "Stores", "Store discovery", "marketplace", {
      priority: 65,
      dependencies: ["marketplace"],
    });

    // Chat capabilities
    registerCapability("ask_sonesaye", "Ask Sonesaye", "AI chat interface", "chat", {
      priority: 90,
    });

    registerCapability("ai_assistant", "AI Assistant", "AI assistant capabilities", "chat", {
      priority: 85,
      dependencies: ["ask_sonesaye"],
    });

    // Business capabilities (future)
    registerCapability("business", "Business Suite", "Business tools", "business", {
      priority: 50,
      enabled: false,
    });
  }

  return {
    registerCapability,
    getCapability,
    getAllCapabilities,
    queryCapabilities,
    getByCategory,
    updateCapability,
    enableCapability,
    disableCapability,
    removeCapability,
    discoverCapabilities,
    getDependencies,
    hasDependencies,
    getStatistics,
    initializeDefaults,
  };
}
