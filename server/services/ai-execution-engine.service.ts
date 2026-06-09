/**
 * AI Execution Engine Service
 * Executes approved actions and plans
 */

export interface ExecutionContext {
  executionId: string;
  planId: string;
  userId: string;
  startTime: number;
  endTime?: number;
  status: 'running' | 'completed' | 'failed' | 'paused' | 'cancelled';
  currentStepId?: string;
  completedSteps: string[];
  failedSteps: string[];
  results: Map<string, any>;
  errors: Map<string, string>;
}

export interface ExecutionResult {
  executionId: string;
  planId: string;
  userId: string;
  status: 'success' | 'partial' | 'failed';
  completedSteps: number;
  failedSteps: number;
  totalSteps: number;
  duration: number;
  results: Record<string, any>;
  errors: Record<string, string>;
}

export class AIExecutionEngineService {
  private executions: Map<string, ExecutionContext> = new Map();
  private executionHistory: ExecutionResult[] = [];
  private pausedExecutions: Set<string> = new Set();

  /**
   * Execute a single action
   */
  async executeAction(
    actionId: string,
    parameters: Record<string, any>,
    userId: string
  ): Promise<{ success: boolean; result?: any; error?: string }> {
    try {
      // Simulate action execution
      const result = await this.simulateActionExecution(actionId, parameters);

      return {
        success: true,
        result,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Execute a complete action plan
   */
  async executePlan(
    planId: string,
    userId: string,
    steps: any[],
    maxRetries: number = 3
  ): Promise<ExecutionResult> {
    const executionId = `exec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();

    const context: ExecutionContext = {
      executionId,
      planId,
      userId,
      startTime,
      status: 'running',
      completedSteps: [],
      failedSteps: [],
      results: new Map(),
      errors: new Map(),
    };

    this.executions.set(executionId, context);

    try {
      // Execute steps in order
      for (const step of steps) {
        if (this.pausedExecutions.has(executionId)) {
          context.status = 'paused';
          break;
        }

        context.currentStepId = step.id;

        let retries = 0;
        let success = false;

        while (retries < maxRetries && !success) {
          try {
            const result = await this.executeAction(step.actionId, step.parameters, userId);

            if (result.success) {
              context.completedSteps.push(step.id);
              context.results.set(step.id, result.result);
              success = true;
            } else {
              retries++;
              if (retries >= maxRetries) {
                context.failedSteps.push(step.id);
                context.errors.set(step.id, result.error || 'Unknown error');
              }
            }
          } catch (error) {
            retries++;
            if (retries >= maxRetries) {
              context.failedSteps.push(step.id);
              context.errors.set(step.id, error instanceof Error ? error.message : 'Unknown error');
            }
          }
        }
      }

      context.status = 'completed';
      context.endTime = Date.now();
    } catch (error) {
      context.status = 'failed';
      context.endTime = Date.now();
    }

    const result = this.createExecutionResult(context);
    this.executionHistory.push(result);

    return result;
  }

  /**
   * Simulate action execution
   */
  private async simulateActionExecution(actionId: string, parameters: Record<string, any>): Promise<any> {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 1000));

    // Simulate action results based on action type
    if (actionId.includes('search')) {
      return {
        query: parameters.query,
        results: [
          { id: '1', name: 'Result 1', score: 0.95 },
          { id: '2', name: 'Result 2', score: 0.87 },
          { id: '3', name: 'Result 3', score: 0.79 },
        ],
        totalCount: 3,
      };
    } else if (actionId.includes('follow') || actionId.includes('join')) {
      return {
        success: true,
        message: `Successfully performed action: ${actionId}`,
        timestamp: Date.now(),
      };
    } else if (actionId.includes('create')) {
      return {
        id: `created-${Date.now()}`,
        action: actionId,
        parameters,
        createdAt: Date.now(),
      };
    } else if (actionId.includes('delete')) {
      return {
        success: true,
        deleted: true,
        action: actionId,
        timestamp: Date.now(),
      };
    } else {
      return {
        action: actionId,
        parameters,
        executed: true,
        timestamp: Date.now(),
      };
    }
  }

  /**
   * Rollback action execution
   */
  async rollbackExecution(executionId: string): Promise<{ success: boolean; message: string }> {
    const context = this.executions.get(executionId);
    if (!context) {
      return {
        success: false,
        message: `Execution ${executionId} not found`,
      };
    }

    // Reverse completed steps
    const reversedSteps = [...context.completedSteps].reverse();

    for (const stepId of reversedSteps) {
      // Simulate rollback
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    context.status = 'cancelled';
    context.endTime = Date.now();

    return {
      success: true,
      message: `Successfully rolled back execution ${executionId}`,
    };
  }

  /**
   * Monitor execution progress
   */
  monitorExecution(executionId: string): { progress: number; status: string; currentStep?: string } {
    const context = this.executions.get(executionId);
    if (!context) {
      return {
        progress: 0,
        status: 'not-found',
      };
    }

    const totalSteps = context.completedSteps.length + context.failedSteps.length;
    const progress = totalSteps > 0 ? (context.completedSteps.length / totalSteps) * 100 : 0;

    return {
      progress,
      status: context.status,
      currentStep: context.currentStepId,
    };
  }

  /**
   * Get execution status
   */
  getExecutionStatus(executionId: string): ExecutionContext | undefined {
    return this.executions.get(executionId);
  }

  /**
   * Pause execution
   */
  pauseExecution(executionId: string): boolean {
    const context = this.executions.get(executionId);
    if (!context || context.status !== 'running') {
      return false;
    }

    this.pausedExecutions.add(executionId);
    context.status = 'paused';
    return true;
  }

  /**
   * Resume execution
   */
  async resumeExecution(executionId: string): Promise<boolean> {
    const context = this.executions.get(executionId);
    if (!context || context.status !== 'paused') {
      return false;
    }

    this.pausedExecutions.delete(executionId);
    context.status = 'running';
    return true;
  }

  /**
   * Get execution history
   */
  getExecutionHistory(userId?: string, limit: number = 50): ExecutionResult[] {
    let history = this.executionHistory;

    if (userId) {
      history = history.filter((r) => r.userId === userId);
    }

    return history.slice(-limit);
  }

  /**
   * Create execution result
   */
  private createExecutionResult(context: ExecutionContext): ExecutionResult {
    const duration = (context.endTime || Date.now()) - context.startTime;
    const results: Record<string, any> = {};
    const errors: Record<string, string> = {};

    for (const [key, value] of context.results) {
      results[key] = value;
    }

    for (const [key, value] of context.errors) {
      errors[key] = value;
    }

    const status =
      context.failedSteps.length === 0
        ? 'success'
        : context.completedSteps.length === 0
          ? 'failed'
          : 'partial';

    return {
      executionId: context.executionId,
      planId: context.planId,
      userId: context.userId,
      status,
      completedSteps: context.completedSteps.length,
      failedSteps: context.failedSteps.length,
      totalSteps: context.completedSteps.length + context.failedSteps.length,
      duration,
      results,
      errors,
    };
  }

  /**
   * Get execution statistics
   */
  getExecutionStats(): {
    totalExecutions: number;
    successfulExecutions: number;
    failedExecutions: number;
    partialExecutions: number;
    averageDuration: number;
    successRate: number;
  } {
    const total = this.executionHistory.length;
    const successful = this.executionHistory.filter((r) => r.status === 'success').length;
    const failed = this.executionHistory.filter((r) => r.status === 'failed').length;
    const partial = this.executionHistory.filter((r) => r.status === 'partial').length;
    const averageDuration =
      total > 0 ? this.executionHistory.reduce((sum, r) => sum + r.duration, 0) / total : 0;
    const successRate = total > 0 ? (successful / total) * 100 : 0;

    return {
      totalExecutions: total,
      successfulExecutions: successful,
      failedExecutions: failed,
      partialExecutions: partial,
      averageDuration,
      successRate,
    };
  }

  /**
   * Reset engine (for testing)
   */
  reset(): void {
    this.executions.clear();
    this.executionHistory = [];
    this.pausedExecutions.clear();
  }
}
