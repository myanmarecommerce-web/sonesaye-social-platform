/**
 * Agent Orchestrator Service
 * Coordinates specialized AI agents and manages multi-agent workflows
 */

export interface AgentTask {
  id: string;
  userId: string;
  description: string;
  preferredAgents: string[];
  assignedAgent?: string;
  status: 'pending' | 'assigned' | 'executing' | 'completed' | 'failed';
  priority: 'low' | 'medium' | 'high';
  createdAt: number;
  assignedAt?: number;
  completedAt?: number;
  result?: any;
  error?: string;
}

export interface AgentWorkflow {
  id: string;
  userId: string;
  description: string;
  steps: WorkflowStep[];
  status: 'pending' | 'executing' | 'completed' | 'failed';
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  results: Map<string, any>;
  errors: Map<string, string>;
}

export interface WorkflowStep {
  id: string;
  agentId: string;
  taskDescription: string;
  dependencies: string[];
  status: 'pending' | 'executing' | 'completed' | 'failed';
  result?: any;
  error?: string;
}

export interface OrchestratorStats {
  totalTasks: number;
  completedTasks: number;
  failedTasks: number;
  averageExecutionTime: number;
  successRate: number;
  totalWorkflows: number;
  completedWorkflows: number;
  agentUtilization: Record<string, number>;
}

export class AgentOrchestratorService {
  private tasks: Map<string, AgentTask> = new Map();
  private workflows: Map<string, AgentWorkflow> = new Map();
  private taskHistory: AgentTask[] = [];
  private workflowHistory: AgentWorkflow[] = [];
  private stats: OrchestratorStats = {
    totalTasks: 0,
    completedTasks: 0,
    failedTasks: 0,
    averageExecutionTime: 0,
    successRate: 0,
    totalWorkflows: 0,
    completedWorkflows: 0,
    agentUtilization: {},
  };

  /**
   * Assign task to appropriate agent
   */
  assignTask(
    userId: string,
    description: string,
    preferredAgents: string[] = [],
    priority: 'low' | 'medium' | 'high' = 'medium'
  ): AgentTask {
    const taskId = `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const task: AgentTask = {
      id: taskId,
      userId,
      description,
      preferredAgents,
      status: 'pending',
      priority,
      createdAt: Date.now(),
    };

    this.tasks.set(taskId, task);
    this.stats.totalTasks++;

    return task;
  }

  /**
   * Coordinate multiple agents
   */
  coordinateAgents(
    userId: string,
    description: string,
    agentIds: string[]
  ): AgentWorkflow {
    const workflowId = `workflow-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const steps = agentIds.map((agentId, index) => ({
      id: `step-${index + 1}`,
      agentId,
      taskDescription: `Execute part of: ${description}`,
      dependencies: index > 0 ? [`step-${index}`] : [],
      status: 'pending' as const,
    }));

    const workflow: AgentWorkflow = {
      id: workflowId,
      userId,
      description,
      steps,
      status: 'pending',
      createdAt: Date.now(),
      results: new Map(),
      errors: new Map(),
    };

    this.workflows.set(workflowId, workflow);
    this.stats.totalWorkflows++;

    return workflow;
  }

  /**
   * Merge results from multiple agents
   */
  mergeResults(workflowId: string): { success: boolean; mergedResult?: any; error?: string } {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) {
      return { success: false, error: `Workflow ${workflowId} not found` };
    }

    try {
      const mergedResult: Record<string, any> = {};

      for (const [stepId, result] of workflow.results) {
        mergedResult[stepId] = result;
      }

      return {
        success: true,
        mergedResult,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to merge results',
      };
    }
  }

  /**
   * Resolve conflicts between agent outputs
   */
  resolveConflicts(
    workflowId: string,
    conflictingResults: Record<string, any>
  ): { resolved: boolean; resolution?: any; strategy?: string } {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) {
      return { resolved: false };
    }

    // Strategy 1: Majority voting
    const resultValues = Object.values(conflictingResults);
    const resultCounts = new Map<string, number>();

    for (const value of resultValues) {
      const key = JSON.stringify(value);
      resultCounts.set(key, (resultCounts.get(key) || 0) + 1);
    }

    let maxCount = 0;
    let resolution: any;

    for (const [key, count] of resultCounts) {
      if (count > maxCount) {
        maxCount = count;
        resolution = JSON.parse(key);
      }
    }

    return {
      resolved: true,
      resolution,
      strategy: 'majority_voting',
    };
  }

  /**
   * Execute multi-agent workflow
   */
  async executeWorkflow(workflowId: string): Promise<{ success: boolean; result?: any; error?: string }> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) {
      return { success: false, error: `Workflow ${workflowId} not found` };
    }

    workflow.status = 'executing';
    workflow.startedAt = Date.now();

    try {
      // Execute steps sequentially
      for (const step of workflow.steps) {
        step.status = 'executing';

        // Simulate agent execution
        await new Promise((resolve) => setTimeout(resolve, Math.random() * 500));

        // Simulate result
        step.result = {
          agentId: step.agentId,
          taskDescription: step.taskDescription,
          timestamp: Date.now(),
          data: `Result from ${step.agentId}`,
        };

        step.status = 'completed';
        workflow.results.set(step.id, step.result);

        // Update agent utilization
        if (!this.stats.agentUtilization[step.agentId]) {
          this.stats.agentUtilization[step.agentId] = 0;
        }
        this.stats.agentUtilization[step.agentId]++;
      }

      // Merge results
      const mergeResult = this.mergeResults(workflowId);
      if (mergeResult.success) {
        workflow.status = 'completed';
        workflow.completedAt = Date.now();
        this.stats.completedWorkflows++;

        return {
          success: true,
          result: mergeResult.mergedResult,
        };
      } else {
        throw new Error(mergeResult.error);
      }
    } catch (error) {
      workflow.status = 'failed';
      workflow.completedAt = Date.now();

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Workflow execution failed',
      };
    }
  }

  /**
   * Get workflow status
   */
  getWorkflowStatus(workflowId: string): AgentWorkflow | undefined {
    return this.workflows.get(workflowId);
  }

  /**
   * Get orchestrator statistics
   */
  getOrchestratorStats(): OrchestratorStats {
    // Recalculate stats
    const completedTasks = this.taskHistory.filter((t) => t.status === 'completed').length;
    const failedTasks = this.taskHistory.filter((t) => t.status === 'failed').length;
    const totalExecutionTime = this.taskHistory.reduce((sum, t) => {
      if (t.completedAt && t.assignedAt) {
        return sum + (t.completedAt - t.assignedAt);
      }
      return sum;
    }, 0);

    const avgTime = this.taskHistory.length > 0 ? totalExecutionTime / this.taskHistory.length : 0;
    const successRate =
      this.taskHistory.length > 0 ? (completedTasks / this.taskHistory.length) * 100 : 0;

    return {
      ...this.stats,
      completedTasks,
      failedTasks,
      averageExecutionTime: avgTime,
      successRate,
    };
  }

  /**
   * Get task by ID
   */
  getTask(taskId: string): AgentTask | undefined {
    return this.tasks.get(taskId);
  }

  /**
   * Update task status
   */
  updateTaskStatus(taskId: string, status: AgentTask['status'], result?: any, error?: string): AgentTask | undefined {
    const task = this.tasks.get(taskId);
    if (!task) return undefined;

    task.status = status;
    if (result) task.result = result;
    if (error) task.error = error;

    if (status === 'completed') {
      task.completedAt = Date.now();
      this.stats.completedTasks++;
    } else if (status === 'failed') {
      task.completedAt = Date.now();
      this.stats.failedTasks++;
    }

    if (status === 'assigned') {
      task.assignedAt = Date.now();
    }

    return task;
  }

  /**
   * Get task history
   */
  getTaskHistory(userId?: string, limit: number = 50): AgentTask[] {
    let history = this.taskHistory;

    if (userId) {
      history = history.filter((t) => t.userId === userId);
    }

    return history.slice(-limit);
  }

  /**
   * Get workflow history
   */
  getWorkflowHistory(userId?: string, limit: number = 50): AgentWorkflow[] {
    let history = this.workflowHistory;

    if (userId) {
      history = history.filter((w) => w.userId === userId);
    }

    return history.slice(-limit);
  }

  /**
   * List all pending tasks
   */
  listPendingTasks(): AgentTask[] {
    return Array.from(this.tasks.values()).filter((t) => t.status === 'pending');
  }

  /**
   * List all executing workflows
   */
  listExecutingWorkflows(): AgentWorkflow[] {
    return Array.from(this.workflows.values()).filter((w) => w.status === 'executing');
  }

  /**
   * Get agent utilization
   */
  getAgentUtilization(): Record<string, number> {
    return { ...this.stats.agentUtilization };
  }

  /**
   * Optimize task assignment
   */
  optimizeTaskAssignment(taskId: string, availableAgents: string[]): string {
    const task = this.tasks.get(taskId);
    if (!task) return '';

    // Strategy: Assign to least utilized agent from preferred list
    let selectedAgent = availableAgents[0];
    let minUtilization = this.stats.agentUtilization[selectedAgent] || 0;

    for (const agentId of availableAgents) {
      const utilization = this.stats.agentUtilization[agentId] || 0;
      if (utilization < minUtilization) {
        minUtilization = utilization;
        selectedAgent = agentId;
      }
    }

    task.assignedAgent = selectedAgent;
    task.status = 'assigned';
    task.assignedAt = Date.now();

    return selectedAgent;
  }

  /**
   * Get workflow execution time
   */
  getWorkflowExecutionTime(workflowId: string): number {
    const workflow = this.workflows.get(workflowId);
    if (!workflow || !workflow.startedAt || !workflow.completedAt) {
      return 0;
    }

    return workflow.completedAt - workflow.startedAt;
  }

  /**
   * Reset orchestrator (for testing)
   */
  reset(): void {
    this.tasks.clear();
    this.workflows.clear();
    this.taskHistory = [];
    this.workflowHistory = [];
    this.stats = {
      totalTasks: 0,
      completedTasks: 0,
      failedTasks: 0,
      averageExecutionTime: 0,
      successRate: 0,
      totalWorkflows: 0,
      completedWorkflows: 0,
      agentUtilization: {},
    };
  }
}
