/**
 * AI Action Planner Service
 * Converts user requests into executable action plans
 */

export interface ActionPlanStep {
  id: string;
  actionId: string;
  order: number;
  parameters: Record<string, any>;
  dependencies: string[];
  estimatedDuration: number;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  result?: any;
  error?: string;
}

export interface ActionPlan {
  id: string;
  userId: string;
  requestText: string;
  steps: ActionPlanStep[];
  totalEstimatedDuration: number;
  approvalRequired: boolean;
  requiredApprovals: number;
  status: 'pending' | 'approved' | 'executing' | 'completed' | 'failed' | 'cancelled';
  createdAt: number;
  updatedAt: number;
  executedAt?: number;
  completedAt?: number;
}

export interface PlanOptimization {
  originalSteps: number;
  optimizedSteps: number;
  timeSaved: number;
  dependenciesReduced: number;
  parallelizableSteps: number;
}

export class AIActionPlannerService {
  private plans: Map<string, ActionPlan> = new Map();
  private planHistory: ActionPlan[] = [];

  /**
   * Build action plan from user request
   */
  buildPlan(userId: string, requestText: string, availableActions: any[]): ActionPlan {
    const planId = `plan-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Parse request and determine required actions
    const steps = this.parseRequest(requestText, availableActions);

    // Calculate total duration
    const totalEstimatedDuration = steps.reduce((sum, step) => sum + step.estimatedDuration, 0);

    // Determine if approval is required
    const approvalRequired = steps.some((step) => {
      const action = availableActions.find((a) => a.id === step.actionId);
      return action && action.approvalLevel > 1;
    });

    const requiredApprovals = steps.filter((step) => {
      const action = availableActions.find((a) => a.id === step.actionId);
      return action && action.approvalLevel === 3;
    }).length;

    const plan: ActionPlan = {
      id: planId,
      userId,
      requestText,
      steps,
      totalEstimatedDuration,
      approvalRequired,
      requiredApprovals,
      status: 'pending',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.plans.set(planId, plan);
    this.planHistory.push(plan);

    return plan;
  }

  /**
   * Parse user request into action steps
   */
  private parseRequest(requestText: string, availableActions: any[]): ActionPlanStep[] {
    const steps: ActionPlanStep[] = [];
    const lowerRequest = requestText.toLowerCase();

    // Simple keyword matching for demonstration
    if (lowerRequest.includes('search') && lowerRequest.includes('group')) {
      steps.push({
        id: 'step-1',
        actionId: 'social.search_groups',
        order: 1,
        parameters: { query: this.extractQuery(requestText) },
        dependencies: [],
        estimatedDuration: 2000,
        status: 'pending',
      });

      steps.push({
        id: 'step-2',
        actionId: 'social.join_group',
        order: 2,
        parameters: { groupId: 'recommended' },
        dependencies: ['step-1'],
        estimatedDuration: 1500,
        status: 'pending',
      });
    } else if (lowerRequest.includes('create') && lowerRequest.includes('post')) {
      steps.push({
        id: 'step-1',
        actionId: 'social.create_draft_post',
        order: 1,
        parameters: { content: this.extractContent(requestText) },
        dependencies: [],
        estimatedDuration: 2000,
        status: 'pending',
      });

      if (lowerRequest.includes('publish')) {
        steps.push({
          id: 'step-2',
          actionId: 'social.publish_post',
          order: 2,
          parameters: { postId: 'draft' },
          dependencies: ['step-1'],
          estimatedDuration: 3000,
          status: 'pending',
        });
      }
    } else if (lowerRequest.includes('search') && lowerRequest.includes('product')) {
      steps.push({
        id: 'step-1',
        actionId: 'marketplace.search_products',
        order: 1,
        parameters: { query: this.extractQuery(requestText) },
        dependencies: [],
        estimatedDuration: 2000,
        status: 'pending',
      });

      if (lowerRequest.includes('save')) {
        steps.push({
          id: 'step-2',
          actionId: 'marketplace.save_product',
          order: 2,
          parameters: { productId: 'search-result' },
          dependencies: ['step-1'],
          estimatedDuration: 1000,
          status: 'pending',
        });
      }
    } else if (lowerRequest.includes('follow') && lowerRequest.includes('page')) {
      steps.push({
        id: 'step-1',
        actionId: 'social.follow_page',
        order: 1,
        parameters: { pageId: this.extractId(requestText) },
        dependencies: [],
        estimatedDuration: 1000,
        status: 'pending',
      });
    } else {
      // Default: search action
      steps.push({
        id: 'step-1',
        actionId: 'marketplace.search_products',
        order: 1,
        parameters: { query: requestText },
        dependencies: [],
        estimatedDuration: 2000,
        status: 'pending',
      });
    }

    return steps;
  }

  /**
   * Extract query from request text
   */
  private extractQuery(text: string): string {
    const match = text.match(/(?:search|find|look for)\s+(.+?)(?:\s+and|\s+to|\.|$)/i);
    return match ? match[1] : text;
  }

  /**
   * Extract content from request text
   */
  private extractContent(text: string): string {
    const match = text.match(/(?:create|write|post)\s+(?:a\s+)?(?:post|message)?\s*:?\s*(.+?)(?:\.|$)/i);
    return match ? match[1] : text;
  }

  /**
   * Extract ID from request text
   */
  private extractId(text: string): string {
    const match = text.match(/(?:page|group|store)\s+(?:named\s+)?(?:id\s+)?([a-zA-Z0-9-]+)/i);
    return match ? match[1] : 'unknown';
  }

  /**
   * Optimize action plan
   */
  optimizePlan(planId: string): PlanOptimization {
    const plan = this.plans.get(planId);
    if (!plan) throw new Error(`Plan ${planId} not found`);

    const originalSteps = plan.steps.length;
    let optimizedSteps = originalSteps;
    let timeSaved = 0;
    let dependenciesReduced = 0;
    let parallelizableSteps = 0;

    // Identify steps that can be parallelized
    const stepsByDependency = new Map<string, number>();
    for (const step of plan.steps) {
      if (step.dependencies.length === 0) {
        parallelizableSteps++;
      }
    }

    // Calculate potential time savings
    if (parallelizableSteps > 1) {
      const parallelTime = Math.max(...plan.steps.map((s) => s.estimatedDuration));
      const sequentialTime = plan.steps.reduce((sum, s) => sum + s.estimatedDuration, 0);
      timeSaved = sequentialTime - parallelTime;
    }

    return {
      originalSteps,
      optimizedSteps,
      timeSaved,
      dependenciesReduced,
      parallelizableSteps,
    };
  }

  /**
   * Validate action plan
   */
  validatePlan(planId: string): { valid: boolean; errors: string[] } {
    const plan = this.plans.get(planId);
    if (!plan) return { valid: false, errors: [`Plan ${planId} not found`] };

    const errors: string[] = [];

    if (!plan.steps || plan.steps.length === 0) {
      errors.push('Plan must have at least one step');
    }

    // Check for circular dependencies
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const hasCycle = (stepId: string): boolean => {
      if (visited.has(stepId)) return false;
      if (visiting.has(stepId)) return true;

      visiting.add(stepId);
      const step = plan.steps.find((s) => s.id === stepId);

      if (step) {
        for (const dep of step.dependencies) {
          if (hasCycle(dep)) return true;
        }
      }

      visiting.delete(stepId);
      visited.add(stepId);
      return false;
    };

    for (const step of plan.steps) {
      if (hasCycle(step.id)) {
        errors.push(`Circular dependency detected in step ${step.id}`);
      }
    }

    // Validate step order
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      for (const dep of step.dependencies) {
        const depStep = plan.steps.find((s) => s.id === dep);
        if (!depStep) {
          errors.push(`Step ${step.id} depends on non-existent step ${dep}`);
        } else if (depStep.order >= step.order) {
          errors.push(`Step ${step.id} depends on step ${dep} which comes after it`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get plan steps
   */
  getPlanSteps(planId: string): ActionPlanStep[] {
    const plan = this.plans.get(planId);
    return plan ? [...plan.steps] : [];
  }

  /**
   * Estimate plan duration
   */
  estimatePlanDuration(planId: string): number {
    const plan = this.plans.get(planId);
    return plan ? plan.totalEstimatedDuration : 0;
  }

  /**
   * Get plan dependencies
   */
  getPlanDependencies(planId: string): Map<string, string[]> {
    const plan = this.plans.get(planId);
    const deps = new Map<string, string[]>();

    if (plan) {
      for (const step of plan.steps) {
        deps.set(step.id, [...step.dependencies]);
      }
    }

    return deps;
  }

  /**
   * Analyze plan risks
   */
  analyzePlanRisks(planId: string): { riskLevel: 'low' | 'medium' | 'high'; risks: string[] } {
    const plan = this.plans.get(planId);
    if (!plan) return { riskLevel: 'low', risks: [] };

    const risks: string[] = [];

    // Check for irreversible actions
    const hasIrreversibleActions = plan.steps.some((step) => step.actionId.includes('delete'));
    if (hasIrreversibleActions) {
      risks.push('Plan contains irreversible actions');
    }

    // Check for high approval requirements
    if (plan.requiredApprovals > 2) {
      risks.push('Plan requires multiple approvals');
    }

    // Check for long execution time
    if (plan.totalEstimatedDuration > 30000) {
      risks.push('Plan has long estimated execution time');
    }

    // Check for complex dependencies
    const maxDependencies = Math.max(...plan.steps.map((s) => s.dependencies.length));
    if (maxDependencies > 3) {
      risks.push('Plan has complex dependencies');
    }

    let riskLevel: 'low' | 'medium' | 'high' = 'low';
    if (risks.length >= 3) riskLevel = 'high';
    else if (risks.length >= 1) riskLevel = 'medium';

    return { riskLevel, risks };
  }

  /**
   * Get plan history
   */
  getPlanHistory(userId?: string): ActionPlan[] {
    if (userId) {
      return this.planHistory.filter((p) => p.userId === userId);
    }
    return [...this.planHistory];
  }

  /**
   * Get plan by ID
   */
  getPlan(planId: string): ActionPlan | undefined {
    return this.plans.get(planId);
  }

  /**
   * Update plan status
   */
  updatePlanStatus(planId: string, status: ActionPlan['status']): ActionPlan | undefined {
    const plan = this.plans.get(planId);
    if (!plan) return undefined;

    plan.status = status;
    plan.updatedAt = Date.now();

    if (status === 'executing') {
      plan.executedAt = Date.now();
    } else if (status === 'completed' || status === 'failed') {
      plan.completedAt = Date.now();
    }

    return plan;
  }

  /**
   * Reset planner (for testing)
   */
  reset(): void {
    this.plans.clear();
    this.planHistory = [];
  }
}
