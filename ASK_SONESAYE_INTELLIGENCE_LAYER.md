# Phase 11E: Ask Sonesaye Intelligence & Knowledge Layer

**Status:** Architecture & Implementation Plan  
**Date:** June 2026  
**Author:** Manus AI

---

## Executive Summary

Phase 11E transforms Sonesaye AI from a simple chat assistant into a comprehensive platform-wide knowledge, discovery, and recommendation engine. This document outlines the intelligence layer architecture, LLM integration, intent detection, recommendation engine, and context management systems.

---

## 1. LLM Integration Layer

### 1.1 Multi-Provider Support

The AI system must support multiple LLM providers for flexibility and resilience:

| Provider | Model | Latency | Cost | Use Case |
|---|---|---|---|---|
| OpenAI | GPT-4, GPT-3.5 | 500-2000ms | High | Primary production |
| Anthropic | Claude 3 | 800-2500ms | Medium | Backup/specialized |
| Local | Llama 2, Mistral | 1000-5000ms | Low | Private deployment |
| Manus Built-in | Internal LLM | 300-1000ms | Included | Default option |

### 1.2 LLM Provider Interface

```typescript
// server/_core/llm-providers/base.provider.ts
interface LLMProvider {
  name: string;
  model: string;
  isAvailable(): Promise<boolean>;
  
  generateResponse(request: {
    messages: Message[];
    maxTokens?: number;
    temperature?: number;
    systemPrompt?: string;
  }): Promise<LLMResponse>;
  
  generateEmbedding(text: string): Promise<number[]>;
  
  getUsageStats(): Promise<UsageStats>;
}

// server/_core/llm-providers/openai.provider.ts
class OpenAIProvider implements LLMProvider {
  async generateResponse(request: LLMRequest): Promise<LLMResponse> {
    const response = await openai.chat.completions.create({
      model: this.model,
      messages: request.messages,
      max_tokens: request.maxTokens,
      temperature: request.temperature,
      system: request.systemPrompt
    });
    
    return {
      content: response.choices[0].message.content,
      usage: {
        inputTokens: response.usage.prompt_tokens,
        outputTokens: response.usage.completion_tokens
      }
    };
  }
}

// server/_core/llm-providers/manus.provider.ts
class ManusLLMProvider implements LLMProvider {
  async generateResponse(request: LLMRequest): Promise<LLMResponse> {
    // Use built-in Manus LLM via invokeLLM helper
    const response = await invokeLLM({
      messages: request.messages,
      temperature: request.temperature
    });
    
    return {
      content: response.choices[0].message.content,
      usage: response.usage
    };
  }
}

// server/_core/llm.ts - LLM Router
class LLMRouter {
  private providers: Map<string, LLMProvider>;
  private primaryProvider: string = 'manus';
  
  async generateResponse(request: LLMRequest): Promise<LLMResponse> {
    try {
      // Try primary provider first
      const provider = this.providers.get(this.primaryProvider);
      if (await provider.isAvailable()) {
        return await provider.generateResponse(request);
      }
    } catch (error) {
      console.error(`Primary provider failed: ${error}`);
    }
    
    // Fallback to secondary providers
    for (const [name, provider] of this.providers) {
      if (name === this.primaryProvider) continue;
      
      try {
        if (await provider.isAvailable()) {
          return await provider.generateResponse(request);
        }
      } catch (error) {
        console.error(`Provider ${name} failed: ${error}`);
      }
    }
    
    throw new Error('No LLM providers available');
  }
}
```

### 1.3 LLM Configuration

```typescript
// server/_core/env.ts
export const LLM_CONFIG = {
  primaryProvider: process.env.LLM_PRIMARY_PROVIDER || 'manus',
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4',
    maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '2000')
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.ANTHROPIC_MODEL || 'claude-3-sonnet',
    maxTokens: parseInt(process.env.ANTHROPIC_MAX_TOKENS || '2000')
  },
  manus: {
    apiUrl: process.env.BUILT_IN_FORGE_API_URL,
    apiKey: process.env.BUILT_IN_FORGE_API_KEY,
    model: 'sonesaye-default'
  }
};
```

---

## 2. AI Orchestration Layer

### 2.1 Request Processing Pipeline

```
User Query
  ↓
[Input Validation]
  - Sanitize input
  - Check rate limits
  - Verify permissions
  ↓
[Intent Detection]
  - Classify query intent
  - Extract entities
  - Identify search domains
  ↓
[Search Execution]
  - Execute domain-specific searches
  - Collect results
  - Apply permissions
  ↓
[Result Processing]
  - Rank results
  - Deduplicate
  - Filter low-quality results
  ↓
[Response Generation]
  - Summarize results
  - Generate recommendations
  - Format response
  ↓
[Context Storage]
  - Store conversation context
  - Update user preferences
  - Log interaction
  ↓
User Receives Response
```

### 2.2 Orchestration Service

```typescript
// server/services/ai-orchestration.service.ts
class AIOrchestrationService {
  async processQuery(
    userId: string,
    conversationId: string,
    query: string,
    context: ConversationContext
  ): Promise<AIResponse> {
    // 1. Validate input
    this.validateQuery(query);
    await this.rateLimitService.checkLimit(userId);
    
    // 2. Detect intent
    const intent = await this.intentDetector.detect(query, context);
    
    // 3. Execute searches
    const searchResults = await this.executeSearches(
      userId,
      query,
      intent
    );
    
    // 4. Process results
    const processedResults = await this.processResults(
      searchResults,
      intent
    );
    
    // 5. Generate response
    const response = await this.generateResponse(
      query,
      processedResults,
      intent,
      context
    );
    
    // 6. Store context
    await this.contextManager.storeContext(
      userId,
      conversationId,
      {
        query,
        intent,
        response,
        timestamp: new Date()
      }
    );
    
    // 7. Log interaction
    await this.auditService.logAIInteraction({
      userId,
      conversationId,
      query,
      intentType: intent.type,
      resultCount: processedResults.length,
      responseLength: response.content.length
    });
    
    return response;
  }
  
  private async executeSearches(
    userId: string,
    query: string,
    intent: QueryIntent
  ): Promise<SearchResult[]> {
    const searches = [];
    
    // Execute searches based on intent
    if (intent.searchDomains.includes('posts')) {
      searches.push(
        this.searchService.searchPosts(userId, query)
      );
    }
    
    if (intent.searchDomains.includes('marketplace')) {
      searches.push(
        this.searchService.searchMarketplace(userId, query)
      );
    }
    
    if (intent.searchDomains.includes('news')) {
      searches.push(
        this.searchService.searchNews(userId, query)
      );
    }
    
    // Execute all searches in parallel
    const results = await Promise.all(searches);
    
    // Flatten and return all results
    return results.flat();
  }
}
```

---

## 3. Query Intent Detection Framework

### 3.1 Intent Types

| Intent Type | Characteristics | Example |
|---|---|---|
| Search | Looking for specific content | "Technology news အကြောင်း ရှာပါ" |
| Recommendation | Wants suggestions | "ကျွန်ုပ်အတွက် အကောင်းဆုံး ကမ္ဘာ့သတင်း ကဘာလဲ" |
| Discovery | Wants to explore | "အနုပညာ အကြောင်း ရှာဖွေပါ" |
| Summarization | Wants overview | "နောက်ဆုံး သတင်းများ အကျဉ်းချုပ် ပြပါ" |
| Platform Help | Wants guidance | "Marketplace မှာ ဘယ်လို အရောင်းအဝယ် လုပ်မလဲ" |

### 3.2 Intent Detector Implementation

```typescript
// server/services/intent-detector.service.ts
class IntentDetectorService {
  async detect(
    query: string,
    context: ConversationContext
  ): Promise<QueryIntent> {
    // 1. Use LLM to classify intent
    const classification = await this.llmRouter.generateResponse({
      systemPrompt: `You are an intent classifier. Classify the user query into one of these intents:
        - search: User is looking for specific content
        - recommendation: User wants suggestions
        - discovery: User wants to explore
        - summarization: User wants an overview
        - help: User wants platform guidance
        
        Return JSON: { intent: string, confidence: number, domains: string[] }`,
      messages: [
        { role: 'user', content: query }
      ]
    });
    
    const classified = JSON.parse(classification.content);
    
    // 2. Extract entities
    const entities = await this.entityExtractor.extract(query);
    
    // 3. Determine search domains
    const domains = this.determineDomains(
      classified.intent,
      entities,
      context
    );
    
    return {
      type: classified.intent,
      confidence: classified.confidence,
      searchDomains: domains,
      entities,
      originalQuery: query,
      timestamp: new Date()
    };
  }
  
  private determineDomains(
    intent: string,
    entities: Entity[],
    context: ConversationContext
  ): string[] {
    const domains = new Set<string>();
    
    // Add default domains based on intent
    if (intent === 'search' || intent === 'discovery') {
      domains.add('posts');
      domains.add('marketplace');
      domains.add('news');
      domains.add('pages');
      domains.add('groups');
    }
    
    // Add domains based on entities
    for (const entity of entities) {
      if (entity.type === 'category') {
        if (entity.value.includes('technology')) {
          domains.add('technology');
        }
        if (entity.value.includes('education')) {
          domains.add('education');
        }
        if (entity.value.includes('business')) {
          domains.add('business');
        }
        if (entity.value.includes('arts')) {
          domains.add('arts-culture');
        }
      }
    }
    
    // Add domains from conversation context
    if (context.lastDomains) {
      context.lastDomains.forEach(d => domains.add(d));
    }
    
    return Array.from(domains);
  }
}
```

---

## 4. Knowledge Response Engine

### 4.1 Response Generation Pipeline

```typescript
// server/services/knowledge-response.service.ts
class KnowledgeResponseService {
  async generateResponse(
    query: string,
    results: SearchResult[],
    intent: QueryIntent,
    context: ConversationContext
  ): Promise<AIResponse> {
    // 1. Prepare context for LLM
    const llmContext = this.prepareLLMContext(
      results,
      intent,
      context
    );
    
    // 2. Generate response using LLM
    const response = await this.llmRouter.generateResponse({
      systemPrompt: this.getSystemPrompt(intent),
      messages: [
        {
          role: 'system',
          content: llmContext
        },
        {
          role: 'user',
          content: query
        }
      ]
    });
    
    // 3. Format response with metadata
    return {
      content: response.content,
      intent: intent.type,
      sources: this.extractSources(results),
      recommendations: await this.generateRecommendations(
        results,
        context
      ),
      followUpQuestions: this.generateFollowUpQuestions(
        query,
        results
      ),
      metadata: {
        generatedAt: new Date(),
        resultCount: results.length,
        llmProvider: 'manus'
      }
    };
  }
  
  private getSystemPrompt(intent: QueryIntent): string {
    switch (intent.type) {
      case 'search':
        return `You are a helpful search assistant. Provide a clear, concise answer based on the search results provided. 
                Always cite your sources. Format your response in a user-friendly way.`;
      
      case 'recommendation':
        return `You are a recommendation expert. Based on the user's query and search results, 
                provide personalized recommendations. Explain why each recommendation is relevant.`;
      
      case 'discovery':
        return `You are a discovery guide. Help the user explore new content and ideas. 
                Provide interesting insights and connections between different content.`;
      
      case 'summarization':
        return `You are a summarization expert. Provide a concise, well-organized summary of the search results. 
                Highlight key points and important information.`;
      
      case 'help':
        return `You are a helpful platform guide. Answer the user's question about how to use the platform. 
                Provide step-by-step instructions when needed.`;
      
      default:
        return `You are a helpful AI assistant. Provide a clear, accurate answer based on the context provided.`;
    }
  }
  
  private prepareLLMContext(
    results: SearchResult[],
    intent: QueryIntent,
    context: ConversationContext
  ): string {
    let context_text = 'Search Results:\n\n';
    
    for (const result of results.slice(0, 10)) {
      context_text += `Title: ${result.title}\n`;
      context_text += `Source: ${result.source}\n`;
      context_text += `Content: ${result.content.substring(0, 500)}...\n`;
      context_text += `Relevance: ${result.relevanceScore}%\n\n`;
    }
    
    if (context.conversationHistory.length > 0) {
      context_text += '\nConversation Context:\n';
      for (const msg of context.conversationHistory.slice(-5)) {
        context_text += `${msg.role}: ${msg.content}\n`;
      }
    }
    
    return context_text;
  }
}
```

---

## 5. Recommendation Engine

### 5.1 Recommendation Types

| Recommendation Type | Data Used | Example |
|---|---|---|
| Content-based | Similar content | "ဒီလို အပိုင်းအခြားရဲ့ အခြား အကြောင်းအရာများ" |
| Collaborative | User preferences | "အလားတူ အသုံးပြုသူများ ကြိုက်သော အကြောင်းအရာများ" |
| Trending | Popularity | "လက်ရှိ လူကြိုက်များသော အကြောင်းအရာများ" |
| Personalized | User history | "သင်ရဲ့ အကျိုးစီးပွားအတွက် အကောင်းဆုံး အကြောင်းအရာများ" |

### 5.2 Recommendation Engine Implementation

```typescript
// server/services/recommendation.service.ts
class RecommendationService {
  async generateRecommendations(
    results: SearchResult[],
    context: ConversationContext,
    userId: string
  ): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = [];
    
    // 1. Content-based recommendations
    const contentBased = await this.contentBasedRecommendations(
      results,
      userId
    );
    recommendations.push(...contentBased);
    
    // 2. Collaborative recommendations
    const collaborative = await this.collaborativeRecommendations(
      userId,
      context
    );
    recommendations.push(...collaborative);
    
    // 3. Trending recommendations
    const trending = await this.trendingRecommendations(
      results,
      userId
    );
    recommendations.push(...trending);
    
    // 4. Personalized recommendations
    const personalized = await this.personalizedRecommendations(
      userId,
      context
    );
    recommendations.push(...personalized);
    
    // 5. Rank and deduplicate
    return this.rankRecommendations(recommendations).slice(0, 5);
  }
  
  private async contentBasedRecommendations(
    results: SearchResult[],
    userId: string
  ): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = [];
    
    for (const result of results.slice(0, 3)) {
      // Find similar content
      const similar = await this.searchService.findSimilar(
        result.id,
        result.type,
        userId
      );
      
      for (const item of similar.slice(0, 2)) {
        recommendations.push({
          id: item.id,
          title: item.title,
          type: item.type,
          reason: `Similar to "${result.title}"`,
          confidence: 0.8,
          url: item.url
        });
      }
    }
    
    return recommendations;
  }
  
  private async personalizedRecommendations(
    userId: string,
    context: ConversationContext
  ): Promise<Recommendation[]> {
    // Get user preferences
    const userProfile = await this.userService.getUserProfile(userId);
    
    // Find content matching user interests
    const matching = await this.searchService.search({
      query: userProfile.interests.join(' '),
      userId,
      limit: 5
    });
    
    return matching.map(item => ({
      id: item.id,
      title: item.title,
      type: item.type,
      reason: 'Matches your interests',
      confidence: 0.7,
      url: item.url
    }));
  }
  
  private rankRecommendations(
    recommendations: Recommendation[]
  ): Recommendation[] {
    // Remove duplicates
    const unique = new Map<string, Recommendation>();
    for (const rec of recommendations) {
      if (!unique.has(rec.id)) {
        unique.set(rec.id, rec);
      }
    }
    
    // Sort by confidence
    return Array.from(unique.values())
      .sort((a, b) => b.confidence - a.confidence);
  }
}
```

---

## 6. Context Management System

### 6.1 Conversation Context Structure

```typescript
interface ConversationContext {
  userId: string;
  conversationId: string;
  messages: Message[];
  lastIntents: QueryIntent[];
  lastSearchDomains: string[];
  userPreferences: UserPreferences;
  sessionStartTime: Date;
  messageCount: number;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  intent?: QueryIntent;
  metadata?: Record<string, any>;
}
```

### 6.2 Context Manager Implementation

```typescript
// server/services/context-manager.service.ts
class ContextManagerService {
  async getContext(
    userId: string,
    conversationId: string
  ): Promise<ConversationContext> {
    // Get conversation history
    const messages = await db.query.messages.findMany({
      where: and(
        eq(messages.conversationId, conversationId),
        eq(messages.userId, userId)
      ),
      orderBy: asc(messages.createdAt),
      limit: 20 // Keep last 20 messages
    });
    
    // Get user preferences
    const userPrefs = await this.userService.getUserPreferences(userId);
    
    // Extract intents from recent messages
    const lastIntents = messages
      .filter(m => m.metadata?.intent)
      .map(m => m.metadata.intent)
      .slice(-5);
    
    // Extract search domains
    const lastDomains = lastIntents
      .flatMap(i => i.searchDomains)
      .filter((d, i, arr) => arr.indexOf(d) === i);
    
    return {
      userId,
      conversationId,
      messages,
      lastIntents,
      lastSearchDomains: lastDomains,
      userPreferences: userPrefs,
      sessionStartTime: new Date(messages[0]?.createdAt || Date.now()),
      messageCount: messages.length
    };
  }
  
  async updateContext(
    userId: string,
    conversationId: string,
    update: Partial<ConversationContext>
  ): Promise<void> {
    // Store updated context
    await db.update(conversations)
      .set({
        metadata: {
          lastIntents: update.lastIntents,
          lastSearchDomains: update.lastSearchDomains,
          messageCount: update.messageCount
        }
      })
      .where(eq(conversations.id, conversationId));
  }
  
  async clearOldContext(
    userId: string,
    maxAge: number = 24 * 60 * 60 * 1000 // 24 hours
  ): Promise<void> {
    const cutoff = new Date(Date.now() - maxAge);
    
    // Delete old messages
    await db.delete(messages)
      .where(and(
        eq(messages.userId, userId),
        lt(messages.createdAt, cutoff)
      ));
  }
}
```

---

## 7. Source Attribution Framework

### 7.1 Source Tracking

```typescript
interface SourceAttribution {
  contentId: string;
  contentType: 'post' | 'news' | 'marketplace' | 'page' | 'group' | 'video' | 'arts';
  title: string;
  author: string;
  url: string;
  permissions: {
    isPublic: boolean;
    allowedUsers: string[];
    allowedGroups: string[];
  };
  relevanceScore: number;
  extractedAt: Date;
}
```

### 7.2 Source Attribution Implementation

```typescript
// server/services/source-attribution.service.ts
class SourceAttributionService {
  async extractSources(
    results: SearchResult[]
  ): Promise<SourceAttribution[]> {
    return results.map(result => ({
      contentId: result.id,
      contentType: result.type,
      title: result.title,
      author: result.author,
      url: result.url,
      permissions: {
        isPublic: result.isPublic,
        allowedUsers: result.allowedUsers || [],
        allowedGroups: result.allowedGroups || []
      },
      relevanceScore: result.relevanceScore,
      extractedAt: new Date()
    }));
  }
  
  formatSourceCitation(source: SourceAttribution): string {
    return `[${source.title}](${source.url}) by ${source.author}`;
  }
  
  generateSourceFootnote(sources: SourceAttribution[]): string {
    let footnote = '\n\n**Sources:**\n';
    
    for (let i = 0; i < sources.length; i++) {
      footnote += `${i + 1}. ${this.formatSourceCitation(sources[i])}\n`;
    }
    
    return footnote;
  }
}
```

---

## 8. AI Memory Rules

### 8.1 Allowed Data

The AI system may store and use:

- Conversation history (current session)
- User query patterns (for intent detection)
- Interaction timestamps
- Search domain preferences
- Recommendation feedback

### 8.2 Restricted Data

The AI system must NOT store or use:

- User passwords or authentication tokens
- Payment information
- Personal identification numbers
- Private messages from other users
- Sensitive business data
- Medical or health information
- Financial records

### 8.3 Memory Implementation

```typescript
// server/services/ai-memory.service.ts
class AIMemoryService {
  async storeConversationData(
    userId: string,
    conversationId: string,
    data: ConversationData
  ): Promise<void> {
    // Only store allowed data types
    const allowedData = {
      query: data.query,
      intent: data.intent,
      domains: data.domains,
      timestamp: data.timestamp,
      userFeedback: data.userFeedback
    };
    
    await db.insert(conversationMemory).values({
      userId,
      conversationId,
      data: allowedData,
      createdAt: new Date()
    });
  }
  
  async getMemory(
    userId: string,
    conversationId: string
  ): Promise<ConversationData[]> {
    return await db.query.conversationMemory.findMany({
      where: and(
        eq(conversationMemory.userId, userId),
        eq(conversationMemory.conversationId, conversationId)
      ),
      orderBy: desc(conversationMemory.createdAt),
      limit: 50
    });
  }
  
  async clearRestrictedData(userId: string): Promise<void> {
    // Ensure no restricted data is stored
    const records = await db.query.conversationMemory.findMany({
      where: eq(conversationMemory.userId, userId)
    });
    
    for (const record of records) {
      // Validate no restricted fields
      if (this.containsRestrictedData(record.data)) {
        await db.delete(conversationMemory)
          .where(eq(conversationMemory.id, record.id));
      }
    }
  }
  
  private containsRestrictedData(data: any): boolean {
    const restrictedKeys = [
      'password', 'token', 'ssn', 'creditCard',
      'medicalInfo', 'financialData', 'privateMessage'
    ];
    
    for (const key of restrictedKeys) {
      if (key in data) return true;
    }
    
    return false;
  }
}
```

---

## 9. Integration with Existing Systems

### 9.1 Search Service Integration

The AI system must use the Search Service (Phase 11C) as the single source of truth:

```typescript
// server/services/ai-orchestration.service.ts
async executeSearches(
  userId: string,
  query: string,
  intent: QueryIntent
): Promise<SearchResult[]> {
  // Always use Search Service
  return await this.searchService.search({
    query,
    userId,
    categories: intent.searchDomains,
    limit: 50
  });
}
```

### 9.2 Chat System Integration

AI responses are delivered through the existing chat system:

```typescript
// server/routers/chat.router.ts
export const chatRouter = router({
  sendMessage: protectedProcedure
    .input(sendMessageSchema)
    .mutation(async ({ ctx, input }) => {
      const conversation = await db.query.conversations.findFirst({
        where: eq(conversations.id, input.conversationId)
      });
      
      if (conversation.isAIConversation) {
        // Route through AI orchestration
        return await aiOrchestration.processQuery(
          ctx.user.id,
          input.conversationId,
          input.content,
          await contextManager.getContext(ctx.user.id, input.conversationId)
        );
      }
      
      // Regular message handling
      return await chatService.sendMessage(ctx.user.id, input);
    })
});
```

---

## 10. Implementation Roadmap

### Phase 11E: Intelligence Layer (Current - 2 weeks)
- Week 1: LLM integration, orchestration, intent detection
- Week 2: Response engine, recommendations, context management

### Phase 11F: Advanced Features (2 weeks)
- Week 1: Multi-language support, advanced analytics
- Week 2: Optimization, hardening, production readiness

### Phase 11G: Production Launch (1 week)
- Final testing, security audit, deployment

---

## 11. Success Criteria

✅ Ask Sonesaye operational  
✅ Multi-domain search and summarization functional  
✅ Recommendation engine functional  
✅ Arts & Culture discovery supported  
✅ No breaking changes  
✅ TypeScript errors = 0  
✅ Backward compatibility maintained  

---

## 12. Next Steps

1. Review and approve architecture
2. Begin Phase 11E implementation
3. Conduct security audit
4. Prepare for Phase 11F
