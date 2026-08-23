/**
 * Sonesaye AI Orchestrator Service
 * EPIC 9 Phase A - AI Operating System Foundation
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Workflow Step
 */
export interface WorkflowStep {
  id: string;
  name: string;
  toolId: string;
  input: Record<string, any>;
  output?: Record<string, any>;
  status: 'pending' | 'running' | 'completed' | 'failed';
  error?: string;
}

/**
 * Workflow
 */
export interface Workflow {
  id: string;
  sessionId: string;
  name: string;
  steps: WorkflowStep[];
  currentStep: number;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'paused';
  result?: Record<string, any>;
  error?: string;
  startTime?: Date;
  endTime?: Date;
  duration?: number;
}

/**
 * AI Orchestrator Service
 */
export class AIOrchestrator {
  private static workflows = new Map<string, Workflow>();
  private static sessionWorkflows = new Map<string, string[]>();

  /**
   * Create workflow
   */
  static async createWorkflow(
    sessionId: string,
    name: string,
    steps: WorkflowStep[]
  ): Promise<Workflow> {
    try {
      const id = uuidv4();

      const workflow: Workflow = {
        id,
        sessionId,
        name,
        steps,
        currentStep: 0,
        status: 'pending',
      };

      this.workflows.set(id, workflow);

      // Index by session
      const sessionWorkflows = this.sessionWorkflows.get(sessionId) || [];
      sessionWorkflows.push(id);
      this.sessionWorkflows.set(sessionId, sessionWorkflows);

      return workflow;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create workflow: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Execute workflow
   */
  static async executeWorkflow(workflowId: string): Promise<Workflow> {
    try {
      const workflow = this.workflows.get(workflowId);

      if (!workflow) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Workflow not found',
        });
      }

      workflow.status = 'running';
      workflow.startTime = new Date();

      // Execute steps sequentially
      for (let i = 0; i < workflow.steps.length; i++) {
        workflow.currentStep = i;
        const step = workflow.steps[i];

        step.status = 'running';

        try {
          // Simulate step execution
          step.output = { success: true, data: step.input };
          step.status = 'completed';
        } catch (error) {
          step.status = 'failed';
          step.error = error instanceof Error ? error.message : 'Unknown error';
          workflow.status = 'failed';
          workflow.error = step.error;
          break;
        }
      }

      if (workflow.status === 'running') {
        workflow.status = 'completed';
        workflow.result = workflow.steps[workflow.steps.length - 1]?.output;
      }

      workflow.endTime = new Date();
      workflow.duration = Math.floor((workflow.endTime.getTime() - (workflow.startTime?.getTime() || 0)) / 1000);

      return workflow;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to execute workflow: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get workflow
   */
  static async getWorkflow(workflowId: string): Promise<Workflow | undefined> {
    try {
      return this.workflows.get(workflowId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get workflow: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get session workflows
   */
  static async getSessionWorkflows(sessionId: string): Promise<Workflow[]> {
    try {
      const workflowIds = this.sessionWorkflows.get(sessionId) || [];

      return workflowIds
        .map((id) => this.workflows.get(id))
        .filter((workflow): workflow is Workflow => workflow !== undefined);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get session workflows: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Pause workflow
   */
  static async pauseWorkflow(workflowId: string): Promise<void> {
    try {
      const workflow = this.workflows.get(workflowId);

      if (!workflow) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Workflow not found',
        });
      }

      workflow.status = 'paused';
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to pause workflow: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Resume workflow
   */
  static async resumeWorkflow(workflowId: string): Promise<Workflow> {
    try {
      const workflow = this.workflows.get(workflowId);

      if (!workflow) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Workflow not found',
        });
      }

      if (workflow.status !== 'paused') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Workflow is not paused',
        });
      }

      return this.executeWorkflow(workflowId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to resume workflow: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Cancel workflow
   */
  static async cancelWorkflow(workflowId: string): Promise<void> {
    try {
      const workflow = this.workflows.get(workflowId);

      if (!workflow) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Workflow not found',
        });
      }

      workflow.status = 'failed';
      workflow.error = 'Workflow cancelled by user';
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to cancel workflow: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalWorkflows: number;
    completedWorkflows: number;
    failedWorkflows: number;
    runningWorkflows: number;
  } {
    const workflows = Array.from(this.workflows.values());

    return {
      totalWorkflows: workflows.length,
      completedWorkflows: workflows.filter((w) => w.status === 'completed').length,
      failedWorkflows: workflows.filter((w) => w.status === 'failed').length,
      runningWorkflows: workflows.filter((w) => w.status === 'running').length,
    };
  }
}

/**
 * Export singleton instance
 */
export const aiOrchestrator = AIOrchestrator;
