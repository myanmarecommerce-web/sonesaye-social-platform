/**
 * AI Approval Workflow Service
 * Manages approval requests and decisions
 */

export interface ApprovalRequest {
  id: string;
  userId: string;
  actionId: string;
  planId: string;
  description: string;
  requiredApprovals: number;
  approvalLevel: 1 | 2 | 3;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  createdAt: number;
  expiresAt: number;
  approvedAt?: number;
  rejectedAt?: number;
  approvals: ApprovalDecision[];
  rejections: ApprovalDecision[];
}

export interface ApprovalDecision {
  id: string;
  approverId: string;
  decision: 'approved' | 'rejected';
  reason: string;
  timestamp: number;
}

export interface ApprovalStats {
  totalRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
  expiredRequests: number;
  pendingRequests: number;
  approvalRate: number;
  averageApprovalTime: number;
  byApprovalLevel: Record<number, number>;
}

export class AIApprovalWorkflowService {
  private approvalRequests: Map<string, ApprovalRequest> = new Map();
  private approvalHistory: ApprovalRequest[] = [];
  private stats: ApprovalStats = {
    totalRequests: 0,
    approvedRequests: 0,
    rejectedRequests: 0,
    expiredRequests: 0,
    pendingRequests: 0,
    approvalRate: 0,
    averageApprovalTime: 0,
    byApprovalLevel: { 1: 0, 2: 0, 3: 0 },
  };

  /**
   * Request approval for an action
   */
  requestApproval(
    userId: string,
    actionId: string,
    planId: string,
    description: string,
    approvalLevel: 1 | 2 | 3,
    requiredApprovals: number = 1
  ): ApprovalRequest {
    const requestId = `approval-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    const request: ApprovalRequest = {
      id: requestId,
      userId,
      actionId,
      planId,
      description,
      requiredApprovals,
      approvalLevel,
      status: 'pending',
      createdAt: Date.now(),
      expiresAt,
      approvals: [],
      rejections: [],
    };

    this.approvalRequests.set(requestId, request);
    this.stats.totalRequests++;
    this.stats.pendingRequests++;
    this.stats.byApprovalLevel[approvalLevel]++;

    return request;
  }

  /**
   * Approve an action
   */
  approveAction(
    requestId: string,
    approverId: string,
    reason: string = 'Approved'
  ): { success: boolean; message: string; request?: ApprovalRequest } {
    const request = this.approvalRequests.get(requestId);
    if (!request) {
      return {
        success: false,
        message: `Approval request ${requestId} not found`,
      };
    }

    if (request.status !== 'pending') {
      return {
        success: false,
        message: `Cannot approve request with status ${request.status}`,
      };
    }

    if (Date.now() > request.expiresAt) {
      request.status = 'expired';
      this.stats.expiredRequests++;
      this.stats.pendingRequests--;
      return {
        success: false,
        message: 'Approval request has expired',
      };
    }

    const decision: ApprovalDecision = {
      id: `decision-${Date.now()}`,
      approverId,
      decision: 'approved',
      reason,
      timestamp: Date.now(),
    };

    request.approvals.push(decision);

    // Check if all required approvals are received
    if (request.approvals.length >= request.requiredApprovals) {
      request.status = 'approved';
      request.approvedAt = Date.now();
      this.stats.approvedRequests++;
      this.stats.pendingRequests--;

      // Calculate average approval time
      const approvalTime = request.approvedAt - request.createdAt;
      this.updateAverageApprovalTime(approvalTime);
    }

    return {
      success: true,
      message: `Action approved by ${approverId}`,
      request,
    };
  }

  /**
   * Reject an action
   */
  rejectAction(
    requestId: string,
    approverId: string,
    reason: string = 'Rejected'
  ): { success: boolean; message: string; request?: ApprovalRequest } {
    const request = this.approvalRequests.get(requestId);
    if (!request) {
      return {
        success: false,
        message: `Approval request ${requestId} not found`,
      };
    }

    if (request.status !== 'pending') {
      return {
        success: false,
        message: `Cannot reject request with status ${request.status}`,
      };
    }

    const decision: ApprovalDecision = {
      id: `decision-${Date.now()}`,
      approverId,
      decision: 'rejected',
      reason,
      timestamp: Date.now(),
    };

    request.rejections.push(decision);
    request.status = 'rejected';
    request.rejectedAt = Date.now();

    this.stats.rejectedRequests++;
    this.stats.pendingRequests--;

    return {
      success: true,
      message: `Action rejected by ${approverId}`,
      request,
    };
  }

  /**
   * Expire approval request
   */
  expireApproval(requestId: string): { success: boolean; message: string } {
    const request = this.approvalRequests.get(requestId);
    if (!request) {
      return {
        success: false,
        message: `Approval request ${requestId} not found`,
      };
    }

    if (request.status !== 'pending') {
      return {
        success: false,
        message: `Cannot expire request with status ${request.status}`,
      };
    }

    request.status = 'expired';
    this.stats.expiredRequests++;
    this.stats.pendingRequests--;

    return {
      success: true,
      message: `Approval request ${requestId} expired`,
    };
  }

  /**
   * Get approval status
   */
  getApprovalStatus(requestId: string): ApprovalRequest | undefined {
    return this.approvalRequests.get(requestId);
  }

  /**
   * List pending approvals
   */
  listPendingApprovals(userId?: string): ApprovalRequest[] {
    let pending = Array.from(this.approvalRequests.values()).filter((r) => r.status === 'pending');

    if (userId) {
      pending = pending.filter((r) => r.userId === userId);
    }

    return pending;
  }

  /**
   * Get approval history
   */
  getApprovalHistory(userId?: string, limit: number = 50): ApprovalRequest[] {
    let history = this.approvalHistory;

    if (userId) {
      history = history.filter((r) => r.userId === userId);
    }

    return history.slice(-limit);
  }

  /**
   * Get approval statistics
   */
  getApprovalStats(): ApprovalStats {
    // Recalculate stats
    const allRequests = Array.from(this.approvalRequests.values());
    const approved = allRequests.filter((r) => r.status === 'approved').length;
    const rejected = allRequests.filter((r) => r.status === 'rejected').length;
    const expired = allRequests.filter((r) => r.status === 'expired').length;
    const pending = allRequests.filter((r) => r.status === 'pending').length;

    const approvalRate =
      this.stats.totalRequests > 0 ? (approved / (approved + rejected + expired)) * 100 : 0;

    return {
      ...this.stats,
      approvedRequests: approved,
      rejectedRequests: rejected,
      expiredRequests: expired,
      pendingRequests: pending,
      approvalRate,
    };
  }

  /**
   * Update average approval time
   */
  private updateAverageApprovalTime(newTime: number): void {
    const approved = Array.from(this.approvalRequests.values()).filter((r) => r.status === 'approved');
    if (approved.length > 0) {
      const totalTime = approved.reduce((sum, r) => {
        if (r.approvedAt) {
          return sum + (r.approvedAt - r.createdAt);
        }
        return sum;
      }, 0);
      this.stats.averageApprovalTime = totalTime / approved.length;
    }
  }

  /**
   * Check if approval is required
   */
  isApprovalRequired(approvalLevel: 1 | 2 | 3): boolean {
    return approvalLevel > 1;
  }

  /**
   * Get approval requirements
   */
  getApprovalRequirements(approvalLevel: 1 | 2 | 3): {
    requiresApproval: boolean;
    approversNeeded: number;
    timeLimit: number;
  } {
    const requirements: Record<number, { requiresApproval: boolean; approversNeeded: number; timeLimit: number }> = {
      1: { requiresApproval: false, approversNeeded: 0, timeLimit: 0 },
      2: { requiresApproval: true, approversNeeded: 1, timeLimit: 24 * 60 * 60 * 1000 },
      3: { requiresApproval: true, approversNeeded: 2, timeLimit: 48 * 60 * 60 * 1000 },
    };

    return requirements[approvalLevel] || requirements[1];
  }

  /**
   * Auto-expire old pending approvals
   */
  autoExpireOldApprovals(): number {
    const now = Date.now();
    let expiredCount = 0;

    for (const [requestId, request] of this.approvalRequests) {
      if (request.status === 'pending' && now > request.expiresAt) {
        request.status = 'expired';
        this.stats.expiredRequests++;
        this.stats.pendingRequests--;
        expiredCount++;
      }
    }

    return expiredCount;
  }

  /**
   * Get approval timeline
   */
  getApprovalTimeline(requestId: string): { created: number; approved?: number; rejected?: number; duration?: number } {
    const request = this.approvalRequests.get(requestId);
    if (!request) {
      return { created: 0 };
    }

    const timeline: any = {
      created: request.createdAt,
    };

    if (request.approvedAt) {
      timeline.approved = request.approvedAt;
      timeline.duration = request.approvedAt - request.createdAt;
    }

    if (request.rejectedAt) {
      timeline.rejected = request.rejectedAt;
      timeline.duration = request.rejectedAt - request.createdAt;
    }

    return timeline;
  }

  /**
   * Reset workflow (for testing)
   */
  reset(): void {
    this.approvalRequests.clear();
    this.approvalHistory = [];
    this.stats = {
      totalRequests: 0,
      approvedRequests: 0,
      rejectedRequests: 0,
      expiredRequests: 0,
      pendingRequests: 0,
      approvalRate: 0,
      averageApprovalTime: 0,
      byApprovalLevel: { 1: 0, 2: 0, 3: 0 },
    };
  }
}
