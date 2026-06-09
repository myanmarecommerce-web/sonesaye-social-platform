/**
 * AI Observability & Safety Governance Service
 * Tracks AI operations and enforces safety policies
 */

export interface AIRequest {
  requestId: string;
  userId: string;
  query: string;
  mode: string;
  timestamp: number;
}

export interface RoutingDecision {
  requestId: string;
  intent: string;
  capabilities: string[];
  confidence: number;
}

export interface ExecutionMetrics {
  requestId: string;
  routingDecision: RoutingDecision;
  startTime: number;
  endTime?: number;
  latency?: number;
  status: "pending" | "completed" | "failed";
  errors?: string[];
}

export interface SafetyPolicy {
  id: string;
  name: string;
  description: string;
  rules: Array<{
    condition: string;
    action: "allow" | "deny" | "review";
    severity: "low" | "medium" | "high";
  }>;
  enabled: boolean;
}

export interface AuditEntry {
  timestamp: number;
  requestId: string;
  userId: string;
  action: string;
  decision: string;
  details: Record<string, any>;
}

export function createAIObservabilityService() {
  const metrics: ExecutionMetrics[] = [];
  const requestMetrics = new Map<string, ExecutionMetrics>();

  /**
   * Track a request
   */
  function trackRequest(request: AIRequest): void {
    // Store for tracking
  }

  /**
   * Track routing decision
   */
  function trackRoute(requestId: string, decision: RoutingDecision): void {
    const metric: ExecutionMetrics = {
      requestId,
      routingDecision: decision,
      startTime: Date.now(),
      status: "pending",
    };

    requestMetrics.set(requestId, metric);
    metrics.push(metric);

    // Keep metrics manageable
    if (metrics.length > 50000) {
      metrics.splice(0, metrics.length - 50000);
    }
  }

  /**
   * Track execution completion
   */
  function trackExecution(
    requestId: string,
    status: "completed" | "failed",
    errors?: string[]
  ): void {
    const metric = requestMetrics.get(requestId);
    if (!metric) return;

    metric.endTime = Date.now();
    metric.latency = metric.endTime - metric.startTime;
    metric.status = status;
    metric.errors = errors;
  }

  /**
   * Get metrics
   */
  function getMetrics(): {
    totalRequests: number;
    completedRequests: number;
    failedRequests: number;
    avgLatency: number;
    errorRate: number;
    capabilityUsage: Record<string, number>;
    intentDistribution: Record<string, number>;
  } {
    const completed = metrics.filter((m) => m.status === "completed").length;
    const failed = metrics.filter((m) => m.status === "failed").length;
    const latencies = metrics
      .filter((m) => m.latency)
      .map((m) => m.latency as number);
    const avgLatency = latencies.length > 0 ? latencies.reduce((a, b) => a + b) / latencies.length : 0;

    const capabilityUsage: Record<string, number> = {};
    const intentDistribution: Record<string, number> = {};

    metrics.forEach((m) => {
      m.routingDecision.capabilities.forEach((cap) => {
        capabilityUsage[cap] = (capabilityUsage[cap] || 0) + 1;
      });

      const intent = m.routingDecision.intent;
      intentDistribution[intent] = (intentDistribution[intent] || 0) + 1;
    });

    return {
      totalRequests: metrics.length,
      completedRequests: completed,
      failedRequests: failed,
      avgLatency,
      errorRate: metrics.length > 0 ? (failed / metrics.length) * 100 : 0,
      capabilityUsage,
      intentDistribution,
    };
  }

  /**
   * Get request metrics
   */
  function getRequestMetrics(requestId: string): ExecutionMetrics | undefined {
    return requestMetrics.get(requestId);
  }

  /**
   * Get latency percentiles
   */
  function getLatencyPercentiles(): {
    p50: number;
    p95: number;
    p99: number;
  } {
    const latencies = metrics
      .filter((m) => m.latency)
      .map((m) => m.latency as number)
      .sort((a, b) => a - b);

    if (latencies.length === 0) {
      return { p50: 0, p95: 0, p99: 0 };
    }

    return {
      p50: latencies[Math.floor(latencies.length * 0.5)],
      p95: latencies[Math.floor(latencies.length * 0.95)],
      p99: latencies[Math.floor(latencies.length * 0.99)],
    };
  }

  /**
   * Get error analysis
   */
  function getErrorAnalysis(): {
    totalErrors: number;
    errorTypes: Record<string, number>;
    errorRate: number;
  } {
    const errors = metrics.filter((m) => m.errors && m.errors.length > 0);
    const errorTypes: Record<string, number> = {};

    errors.forEach((m) => {
      m.errors?.forEach((error) => {
        const errorType = error.split(":")[0] || "unknown";
        errorTypes[errorType] = (errorTypes[errorType] || 0) + 1;
      });
    });

    return {
      totalErrors: errors.length,
      errorTypes,
      errorRate: metrics.length > 0 ? (errors.length / metrics.length) * 100 : 0,
    };
  }

  return {
    trackRequest,
    trackRoute,
    trackExecution,
    getMetrics,
    getRequestMetrics,
    getLatencyPercentiles,
    getErrorAnalysis,
  };
}

export function createAISafetyGovernanceService() {
  const policies: SafetyPolicy[] = [];
  const auditLog: AuditEntry[] = [];
  const rateLimits = new Map<string, { count: number; resetTime: number }>();

  /**
   * Register a safety policy
   */
  function registerPolicy(policy: SafetyPolicy): void {
    policies.push(policy);
  }

  /**
   * Validate a request against policies
   */
  function validateRequest(
    userId: string,
    query: string,
    context?: Record<string, any>
  ): { allowed: boolean; reason?: string; requiresReview?: boolean } {
    // Check rate limiting
    const rateLimitCheck = checkRateLimit(userId);
    if (!rateLimitCheck.allowed) {
      auditLog.push({
        timestamp: Date.now(),
        requestId: `audit_${Date.now()}`,
        userId,
        action: "validate_request",
        decision: "denied",
        details: { reason: "rate_limit_exceeded" },
      });
      return { allowed: false, reason: "Rate limit exceeded" };
    }

    // Check content policies
    const contentCheck = checkContentPolicy(query);
    if (!contentCheck.allowed) {
      auditLog.push({
        timestamp: Date.now(),
        requestId: `audit_${Date.now()}`,
        userId,
        action: "validate_request",
        decision: "denied",
        details: { reason: contentCheck.reason },
      });
      return { allowed: false, reason: contentCheck.reason };
    }

    // Check if requires review
    if (contentCheck.requiresReview) {
      auditLog.push({
        timestamp: Date.now(),
        requestId: `audit_${Date.now()}`,
        userId,
        action: "validate_request",
        decision: "review_required",
        details: { reason: "content_requires_review" },
      });
      return { allowed: true, requiresReview: true };
    }

    auditLog.push({
      timestamp: Date.now(),
      requestId: `audit_${Date.now()}`,
      userId,
      action: "validate_request",
      decision: "allowed",
      details: { query },
    });

    return { allowed: true };
  }

  /**
   * Check rate limit
   */
  function checkRateLimit(userId: string): { allowed: boolean } {
    const now = Date.now();
    const limit = rateLimits.get(userId);

    if (!limit || now > limit.resetTime) {
      rateLimits.set(userId, { count: 1, resetTime: now + 60000 }); // 1 minute window
      return { allowed: true };
    }

    if (limit.count >= 100) {
      // 100 requests per minute
      return { allowed: false };
    }

    limit.count++;
    return { allowed: true };
  }

  /**
   * Check content policy
   */
  function checkContentPolicy(query: string): {
    allowed: boolean;
    reason?: string;
    requiresReview?: boolean;
  } {
    const lowerQuery = query.toLowerCase();

    // Block harmful content
    const blockedKeywords = ["malware", "exploit", "hack", "illegal"];
    if (blockedKeywords.some((keyword) => lowerQuery.includes(keyword))) {
      return { allowed: false, reason: "Content violates safety policy" };
    }

    // Flag for review
    const reviewKeywords = ["sensitive", "private", "confidential"];
    if (reviewKeywords.some((keyword) => lowerQuery.includes(keyword))) {
      return { allowed: true, requiresReview: true };
    }

    return { allowed: true };
  }

  /**
   * Enforce policy
   */
  function enforcePolicy(
    userId: string,
    action: string,
    context: Record<string, any>
  ): { enforced: boolean; action: "allow" | "deny" | "review" } {
    // Apply policies
    for (const policy of policies) {
      if (!policy.enabled) continue;

      for (const rule of policy.rules) {
        // Simple rule matching
        if (context.query?.includes(rule.condition)) {
          auditLog.push({
            timestamp: Date.now(),
            requestId: `audit_${Date.now()}`,
            userId,
            action: "enforce_policy",
            decision: rule.action,
            details: { policy: policy.id, rule: rule.condition },
          });

          return {
            enforced: true,
            action: rule.action,
          };
        }
      }
    }

    return { enforced: false, action: "allow" };
  }

  /**
   * Audit decision
   */
  function auditDecision(
    userId: string,
    requestId: string,
    action: string,
    decision: string,
    details: Record<string, any>
  ): void {
    auditLog.push({
      timestamp: Date.now(),
      requestId,
      userId,
      action,
      decision,
      details,
    });

    // Keep audit log manageable
    if (auditLog.length > 100000) {
      auditLog.splice(0, auditLog.length - 100000);
    }
  }

  /**
   * Get audit log
   */
  function getAuditLog(limit: number = 100): AuditEntry[] {
    return auditLog.slice(-limit);
  }

  /**
   * Get audit summary
   */
  function getAuditSummary(): {
    totalEntries: number;
    allowedRequests: number;
    deniedRequests: number;
    reviewRequests: number;
    denialRate: number;
  } {
    const allowed = auditLog.filter((e) => e.decision === "allowed").length;
    const denied = auditLog.filter((e) => e.decision === "denied").length;
    const review = auditLog.filter((e) => e.decision === "review_required").length;

    return {
      totalEntries: auditLog.length,
      allowedRequests: allowed,
      deniedRequests: denied,
      reviewRequests: review,
      denialRate: auditLog.length > 0 ? (denied / auditLog.length) * 100 : 0,
    };
  }

  /**
   * Get user activity
   */
  function getUserActivity(userId: string, limit: number = 100): AuditEntry[] {
    return auditLog.filter((e) => e.userId === userId).slice(-limit);
  }

  return {
    registerPolicy,
    validateRequest,
    checkRateLimit,
    checkContentPolicy,
    enforcePolicy,
    auditDecision,
    getAuditLog,
    getAuditSummary,
    getUserActivity,
  };
}
