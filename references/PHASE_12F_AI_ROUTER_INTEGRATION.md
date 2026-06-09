# Phase 12F: AI Router Integration & Platform-Wide Intelligence Activation

## Overview

Phase 12F connects all AI systems (search, discovery, personalization, memory, reasoning, knowledge) into a unified runtime that orchestrates intelligent responses across the entire Ask Sonesaye platform.

## Architecture

```
User Query
    ↓
[AI Router Service] - Route to appropriate capabilities
    ↓
[Capability Registry] - Discover available capabilities
    ↓
[Workflow Engine] - Build execution plan
    ↓
[Parallel Execution] - Execute multiple capabilities
    ↓
[Response Generation] - Synthesize response
    ↓
[Observability] - Track metrics
    ↓
[Safety Governance] - Audit & compliance
    ↓
Final Response
```

## Core Services

### 1. AIRouterService (Central Orchestration)

**Responsibility:** Route user requests to appropriate capabilities based on intent and context.

**Key Functions:**
- `routeRequest(request: AIRequest): RoutingDecision` - Route request to capabilities
- `detectIntent(query: string): string` - Detect user intent
- `selectCapabilities(intent, mode): string[]` - Select capabilities
- `buildExecutionPlan(intent, capabilities, request): ExecutionStep[]` - Build execution plan
- `calculateRoutingConfidence(intent, capabilities): number` - Calculate confidence
- `generateRoutingReasoning(intent, capabilities): string` - Generate reasoning
- `recordRoutingMetrics(intent, capabilities, success, executionTime)` - Record metrics
- `getMetrics(): RoutingMetrics` - Get routing metrics
- `getHistory(limit): RoutingHistory[]` - Get request history
- `getCapabilityStats()` - Get capability statistics
- `getIntentDistribution()` - Get intent distribution
- `resetMetrics()` - Reset metrics

**Routing Modes:**
- `search` - Search-focused routing
- `discovery` - Discovery-focused routing
- `recommendation` - Recommendation-focused routing
- `memory` - Memory-focused routing
- `reasoning` - Reasoning-focused routing
- `hybrid` - Multiple capabilities (default)

### 2. CapabilityRegistryService (Capability Discovery)

**Responsibility:** Manage and discover available AI capabilities.

**Key Functions:**
- `registerCapability(id, name, description, category, config)` - Register capability
- `getCapability(id)` - Get capability by ID
- `queryCapabilities(filters)` - Query capabilities with filters
- `getByCategory(category)` - Get capabilities by category
- `enableCapability(id)` - Enable capability
- `disableCapability(id)` - Disable capability
- `initializeDefaults()` - Initialize default capabilities
- `getStatistics()` - Get capability statistics

**Default Capabilities:**
- `search` - Full-text search
- `search_index` - Search indexing
- `discovery` - Content discovery
- `personalization` - Personalized ranking
- `recommendations` - Recommendations
- `memory` - Memory retrieval
- `reasoning` - Reasoning & synthesis
- `knowledge` - Knowledge orchestration
- `arts_culture` - Arts & culture discovery

### 3. AIWorkflowEngine (Workflow Execution)

**Responsibility:** Execute workflows of capabilities in parallel.

**Key Functions:**
- `createWorkflow(steps): string` - Create workflow
- `executeWorkflow(workflowId): Promise<WorkflowResult>` - Execute workflow
- `getWorkflow(workflowId)` - Get workflow
- `getMetrics()` - Get workflow metrics
- `cancelWorkflow(workflowId)` - Cancel workflow

**Workflow Execution:**
- Parallel execution of independent steps
- Sequential execution of dependent steps
- Timeout handling
- Retry logic
- Error recovery

### 4. ResponseGenerationService (Response Synthesis)

**Responsibility:** Generate coherent responses from workflow results.

**Key Functions:**
- `generateResponse(options)` - Generate response
- `extractRecommendations(results)` - Extract recommendations
- `extractSources(results)` - Extract sources
- `formatResponse(response)` - Format response
- `synthesizeExplanation(results)` - Synthesize explanation

**Response Format:**
```typescript
{
  answer: string;
  sources: Array<{
    id: string;
    type: string;
    title: string;
    confidence: number;
  }>;
  recommendations: Array<{
    id: string;
    title: string;
    score: number;
  }>;
  explanations: string[];
  confidence: number;
}
```

### 5. AIObservabilityService (Metrics & Monitoring)

**Responsibility:** Track and monitor AI system performance.

**Key Functions:**
- `trackRoute(requestId, routingInfo)` - Track routing decision
- `trackExecution(requestId, status, errors?)` - Track execution
- `getMetrics()` - Get observability metrics
- `getLatencyPercentiles()` - Get latency percentiles
- `getErrorAnalysis()` - Get error analysis
- `getRequestTimeline(requestId)` - Get request timeline

**Metrics Tracked:**
- Total requests
- Completed requests
- Failed requests
- Average latency
- Error rate
- Capability usage
- Intent distribution

### 6. AISafetyGovernanceService (Safety & Compliance)

**Responsibility:** Enforce safety policies and audit AI decisions.

**Key Functions:**
- `validateRequest(userId, query, context)` - Validate request
- `checkRateLimit(userId)` - Check rate limit
- `auditDecision(userId, requestId, action, result, metadata)` - Audit decision
- `getAuditLog(limit)` - Get audit log
- `getAuditSummary()` - Get audit summary
- `getUserActivity(userId, limit)` - Get user activity

**Safety Policies:**
- Content validation (block harmful content)
- Rate limiting (100 requests per hour per user)
- Audit logging (all decisions logged)
- User activity tracking

## API Endpoints

### Execute AI Request
```typescript
POST /api/trpc/ai.execute
{
  query: string;
  mode?: "search" | "discovery" | "recommendation" | "memory" | "reasoning" | "hybrid";
  context?: Record<string, any>;
}

Response:
{
  success: boolean;
  requestId: string;
  answer: string;
  sources: Array<{id, type, title, confidence}>;
  recommendations: Array<{id, title, score}>;
  confidence: number;
  executionTime: number;
}
```

### Get Capabilities
```typescript
GET /api/trpc/ai.capabilities

Response:
{
  capabilities: Array<{
    id: string;
    name: string;
    description: string;
    category: string;
    enabled: boolean;
    priority: number;
  }>;
  total: number;
  byCategory: Record<string, number>;
}
```

### Get Metrics
```typescript
GET /api/trpc/ai.metrics

Response:
{
  routing: RoutingMetrics;
  observability: ObservabilityMetrics;
  workflow: WorkflowMetrics;
  timestamp: number;
}
```

### Get Request History
```typescript
GET /api/trpc/ai.history?limit=50

Response:
{
  requests: Array<{
    requestId: string;
    timestamp: number;
    intent: string;
    capabilities: string[];
    success: boolean;
    executionTime: number;
  }>;
  total: number;
}
```

### Explain Recommendation
```typescript
POST /api/trpc/ai.explainRecommendation
{
  query: string;
  workflowResults: Record<string, any>;
}

Response:
{
  answer: string;
  explanations: string[];
  confidence: number;
}
```

### Get Capability Statistics
```typescript
GET /api/trpc/ai.capabilityStats

Response:
{
  statistics: Record<string, {usage: number; percentage: number}>;
  total: number;
}
```

### System Health
```typescript
GET /api/trpc/ai.health

Response:
{
  status: "healthy" | "degraded" | "unhealthy";
  services: Record<string, {status: string; latency: number}>;
  uptime: number;
  timestamp: number;
}
```

## Usage Examples

### Basic Search
```typescript
const response = await trpc.ai.execute.mutate({
  query: "find Myanmar photography",
  mode: "search",
});

// Response:
// {
//   answer: "Found 42 Myanmar photography posts...",
//   sources: [{id: "post1", type: "post", title: "...", confidence: 0.95}],
//   confidence: 0.92
// }
```

### Discovery with Context
```typescript
const response = await trpc.ai.execute.mutate({
  query: "discover new artists",
  mode: "discovery",
  context: {
    interests: ["photography", "digital art"],
    language: "en"
  },
});
```

### Hybrid Mode
```typescript
const response = await trpc.ai.execute.mutate({
  query: "find and recommend photography for me",
  mode: "hybrid",
});

// Combines search, personalization, and recommendations
```

### Get Metrics
```typescript
const metrics = await trpc.ai.metrics.query();

// Response includes:
// - Routing metrics (intents, capabilities, confidence)
// - Observability metrics (latency, errors, throughput)
// - Workflow metrics (success rate, duration)
```

## Performance Characteristics

### Latency
- Average routing: 50-100ms
- Workflow execution: 500-2000ms
- Response generation: 100-300ms
- Total end-to-end: 700-2500ms

### Throughput
- Single user: 100+ requests/hour
- Platform: 1000+ concurrent requests
- Capability parallelization: 5-8x speedup

### Reliability
- Success rate: 99.5%+
- Error recovery: Automatic retry with backoff
- Graceful degradation: Fallback capabilities

## Monitoring & Observability

### Key Metrics
- Request volume by intent
- Capability usage distribution
- Latency percentiles (p50, p95, p99)
- Error rate and types
- User activity patterns

### Dashboards
- Real-time request tracking
- Capability performance
- Error analysis
- User activity heatmaps

### Alerts
- High error rate (>5%)
- High latency (p99 > 5s)
- Capability failures
- Rate limit violations

## Safety & Compliance

### Content Validation
- Harmful content detection
- Sensitive information filtering
- Policy enforcement

### Rate Limiting
- 100 requests/hour per user
- 10,000 requests/hour per platform
- Burst allowance: 20 requests/minute

### Audit Logging
- All requests logged
- Decision rationale captured
- User activity tracked
- Compliance reporting

## Integration Points

### With Search System
- Uses SearchIndexService for full-text search
- Integrates with RankingService for result ranking
- Connects to SummarizationEngine for summaries

### With Personalization
- Uses UserInterestGraphService for interests
- Integrates with PersonalizationEngine for ranking
- Connects to RecommendationProfileService

### With Memory System
- Uses ConversationContextService for context
- Integrates with SessionMemoryService
- Connects to LongTermMemoryService

### With Knowledge System
- Uses KnowledgeOrchestratorService
- Integrates with ReasoningEngineService
- Connects to SourceAttributionService

## Future Enhancements

1. **ML-based Routing** - Learn optimal capability combinations
2. **Adaptive Workflows** - Adjust execution based on results
3. **Multi-language Support** - Support queries in multiple languages
4. **Advanced Reasoning** - Multi-step reasoning chains
5. **Personalized Explanations** - User-specific explanation styles
6. **Real-time Feedback** - Learn from user feedback
7. **Distributed Execution** - Scale across multiple servers

## Troubleshooting

### High Latency
- Check capability performance
- Review workflow execution plan
- Optimize parallel execution

### High Error Rate
- Check safety policies
- Review error logs
- Validate input data

### Low Confidence Scores
- Review routing decision
- Check capability availability
- Validate source data

## References

- Phase 11F: Ask Sonesaye MVP Implementation
- Phase 12A: Public Beta Rollout & Search Index Infrastructure
- Phase 12B: Arts & Culture Discovery Engine
- Phase 12C: Personalization & User Interest Graph Foundation
- Phase 12D: Ask Sonesaye Memory & Context System
- Phase 12E: Ask Sonesaye Knowledge & Reasoning Layer
