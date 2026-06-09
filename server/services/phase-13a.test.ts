/**
 * Phase 13A: SYSTEM_AI Permanent Assistant Account
 * Comprehensive test suite for all services
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { SystemAIAccountService } from './system-ai-account.service';
import { AIConversationService } from './ai-conversation.service';
import { AIChatMemoryBridge } from './ai-chat-memory-bridge';
import { AIContactProvisioningService } from './ai-contact-provisioning.service';
import { AIRecommendationBridge } from './ai-recommendation-bridge';
import { AIPlatformHelpService } from './ai-platform-help.service';

describe('Phase 13A: SYSTEM_AI Services', () => {
  let systemAIService: SystemAIAccountService;
  let conversationService: AIConversationService;
  let memoryBridge: AIChatMemoryBridge;
  let provisioningService: AIContactProvisioningService;
  let recommendationBridge: AIRecommendationBridge;
  let helpService: AIPlatformHelpService;

  beforeEach(() => {
    systemAIService = new SystemAIAccountService();
    conversationService = new AIConversationService();
    memoryBridge = new AIChatMemoryBridge();
    provisioningService = new AIContactProvisioningService();
    recommendationBridge = new AIRecommendationBridge();
    helpService = new AIPlatformHelpService();
  });

  describe('SystemAIAccountService', () => {
    it('should create SYSTEM_AI account', () => {
      const account = systemAIService.createSystemAccount();
      expect(account).toBeDefined();
      expect(account.username).toBe('SYSTEM_AI');
      expect(account.isSystemAccount).toBe(true);
      expect(account.isVerified).toBe(true);
    });

    it('should ensure availability', () => {
      const isAvailable = systemAIService.ensureAvailability();
      expect(isAvailable).toBe(true);
    });

    it('should get system profile', () => {
      const profile = systemAIService.getSystemProfile();
      expect(profile).toBeDefined();
      expect(profile?.username).toBe('SYSTEM_AI');
    });

    it('should update presence status', () => {
      const presence = systemAIService.updatePresence('online');
      expect(presence.status).toBe('online');
      expect(presence.isActive).toBe(true);
    });

    it('should record conversation', () => {
      systemAIService.recordConversation('user-1');
      const metrics = systemAIService.getMetrics();
      expect(metrics.dailyConversations).toBeGreaterThan(0);
    });

    it('should record search request', () => {
      systemAIService.recordSearchRequest();
      const metrics = systemAIService.getMetrics();
      expect(metrics.searchRequests).toBeGreaterThan(0);
    });

    it('should record help request', () => {
      systemAIService.recordHelpRequest();
      const metrics = systemAIService.getMetrics();
      expect(metrics.helpRequests).toBeGreaterThan(0);
    });

    it('should get health status', () => {
      const health = systemAIService.getHealthStatus();
      expect(health.isHealthy).toBe(true);
      expect(health.isEnabled).toBe(true);
      expect(health.isOnline).toBe(true);
    });
  });

  describe('AIConversationService', () => {
    it('should create conversation', () => {
      const conv = conversationService.createConversation('user-1', 'test');
      expect(conv).toBeDefined();
      expect(conv.userId).toBe('user-1');
      expect(conv.status).toBe('active');
    });

    it('should process user message', () => {
      const conv = conversationService.createConversation('user-1');
      const message = conversationService.processMessage(conv.id, 'user-1', 'Hello');
      expect(message.content).toBe('Hello');
      expect(message.senderType).toBe('user');
    });

    it('should build AI response', () => {
      const conv = conversationService.createConversation('user-1');
      const response = conversationService.buildResponse(conv.id, 'Response text', 0.9);
      expect(response.content).toBe('Response text');
      expect(response.confidence).toBe(0.9);
    });

    it('should get conversation history', () => {
      const conv = conversationService.createConversation('user-1');
      conversationService.processMessage(conv.id, 'user-1', 'Message 1');
      conversationService.buildResponse(conv.id, 'Response 1');
      const history = conversationService.getConversationHistory(conv.id);
      expect(history.length).toBeGreaterThan(0);
    });

    it('should end conversation', () => {
      const conv = conversationService.createConversation('user-1');
      const ended = conversationService.endConversation(conv.id);
      expect(ended?.status).toBe('ended');
      expect(ended?.endTime).toBeDefined();
    });

    it('should get user conversations', () => {
      conversationService.createConversation('user-1');
      conversationService.createConversation('user-1');
      const convs = conversationService.getUserConversations('user-1');
      expect(convs.length).toBeGreaterThanOrEqual(2);
    });

    it('should get conversation statistics', () => {
      const conv = conversationService.createConversation('user-1');
      conversationService.processMessage(conv.id, 'user-1', 'Hello');
      conversationService.buildResponse(conv.id, 'Hi there');
      const stats = conversationService.getConversationStats(conv.id);
      expect(stats.messageCount).toBeGreaterThan(0);
      expect(stats.userMessages).toBeGreaterThan(0);
      expect(stats.aiMessages).toBeGreaterThan(0);
    });
  });

  describe('AIChatMemoryBridge', () => {
    it('should load context', () => {
      const context = memoryBridge.loadContext('conv-1', 'user-1');
      expect(context).toBeDefined();
      expect(context.userId).toBe('user-1');
    });

    it('should save context', () => {
      const context = memoryBridge.loadContext('conv-1', 'user-1');
      const saved = memoryBridge.saveContext('conv-1', 'user-1', {
        ...context,
        contextSummary: 'Test summary',
      });
      expect(saved.contextSummary).toBe('Test summary');
    });

    it('should store memory', () => {
      const entry = memoryBridge.storeMemory('user-1', 'key1', 'value1', 'test');
      expect(entry.key).toBe('key1');
      expect(entry.value).toBe('value1');
    });

    it('should retrieve memory', () => {
      memoryBridge.storeMemory('user-1', 'key1', 'value1');
      const entry = memoryBridge.retrieveMemory('user-1', 'key1');
      expect(entry?.value).toBe('value1');
    });

    it('should sync memory', () => {
      memoryBridge.syncMemory('conv-1', 'user-1', { test: 'data' });
      const context = memoryBridge.loadContext('conv-1', 'user-1');
      expect(context.shortTermMemory.length).toBeGreaterThan(0);
    });

    it('should get memory statistics', () => {
      memoryBridge.storeMemory('user-1', 'key1', 'value1');
      memoryBridge.storeMemory('user-1', 'key2', 'value2');
      const stats = memoryBridge.getMemoryStats('user-1');
      expect(stats.totalMemories).toBeGreaterThanOrEqual(2);
    });

    it('should clear context', () => {
      memoryBridge.loadContext('conv-1', 'user-1');
      const cleared = memoryBridge.clearContext('conv-1');
      expect(cleared).toBe(true);
    });
  });

  describe('AIContactProvisioningService', () => {
    it('should provision user', async () => {
      const status = await provisioningService.provisionForUser('user-1');
      expect(status.isProvisioned).toBe(true);
      expect(status.status).toBe('provisioned');
    });

    it('should verify provisioning', () => {
      provisioningService.provisionForUser('user-1');
      const status = provisioningService.verifyProvisioning('user-1');
      expect(status.isProvisioned).toBe(true);
    });

    it('should get provisioning status', async () => {
      await provisioningService.provisionForUser('user-1');
      const status = provisioningService.getProvisioningStatus('user-1');
      expect(status.isProvisioned).toBe(true);
    });

    it('should get AI contact', async () => {
      await provisioningService.provisionForUser('user-1');
      const contact = provisioningService.getAIContact('user-1');
      expect(contact).toBeDefined();
      expect(contact?.isSystemContact).toBe(true);
    });

    it('should update last interaction', async () => {
      await provisioningService.provisionForUser('user-1');
      const contact = provisioningService.updateLastInteraction('user-1');
      expect(contact?.lastInteraction).toBeDefined();
    });

    it('should get provisioning statistics', async () => {
      await provisioningService.provisionForUser('user-1');
      await provisioningService.provisionForUser('user-2');
      const stats = provisioningService.getProvisioningStats();
      expect(stats.totalUsers).toBeGreaterThanOrEqual(2);
      expect(stats.provisionedUsers).toBeGreaterThanOrEqual(2);
    });

    it('should batch provision users', async () => {
      const results = await provisioningService.batchProvision(['user-1', 'user-2', 'user-3']);
      expect(results.length).toBe(3);
      expect(results.every((r) => r.isProvisioned)).toBe(true);
    });
  });

  describe('AIRecommendationBridge', () => {
    it('should recommend products', () => {
      const recs = recommendationBridge.recommendProducts('user-1', {}, 5);
      expect(recs.length).toBeGreaterThan(0);
      expect(recs[0].relevanceScore).toBeDefined();
    });

    it('should recommend creators', () => {
      const recs = recommendationBridge.recommendCreators('user-1', [], 5);
      expect(recs.length).toBeGreaterThan(0);
      expect(recs[0].followerCount).toBeDefined();
    });

    it('should recommend pages', () => {
      const recs = recommendationBridge.recommendPages('user-1', '', 5);
      expect(recs.length).toBeGreaterThan(0);
      expect(recs[0].category).toBeDefined();
    });

    it('should recommend groups', () => {
      const recs = recommendationBridge.recommendGroups('user-1', [], 5);
      expect(recs.length).toBeGreaterThan(0);
      expect(recs[0].memberCount).toBeDefined();
    });

    it('should recommend content', () => {
      const recs = recommendationBridge.recommendContent('user-1', 'all', 10);
      expect(recs.length).toBeGreaterThan(0);
      expect(recs[0].type).toBeDefined();
    });

    it('should get recommendation statistics', () => {
      recommendationBridge.recommendProducts('user-1', {}, 5);
      const stats = recommendationBridge.getRecommendationStats();
      expect(stats.totalRecommendations).toBeGreaterThan(0);
    });

    it('should get recommendation history', () => {
      recommendationBridge.recommendProducts('user-1', {}, 5);
      const history = recommendationBridge.getRecommendationHistory('user-1');
      expect(history.length).toBeGreaterThan(0);
    });
  });

  describe('AIPlatformHelpService', () => {
    it('should explain feature', () => {
      const explanation = helpService.explainFeature('posts');
      expect(explanation.featureName).toBe('Posts');
      expect(explanation.description).toBeDefined();
    });

    it('should guide user', () => {
      const guide = helpService.guideUser('user-1', 'create-post');
      expect(guide.title).toBeDefined();
      expect(guide.steps.length).toBeGreaterThan(0);
    });

    it('should answer platform questions', () => {
      const answer = helpService.answerPlatformQuestions('How do I create an account');
      expect(answer).toBeDefined();
      expect(answer.length).toBeGreaterThan(0);
    });

    it('should get help topics', () => {
      const topics = helpService.getHelpTopics();
      expect(topics.length).toBeGreaterThan(0);
    });

    it('should search help topics', () => {
      const results = helpService.searchHelpTopics('post');
      expect(results.length).toBeGreaterThan(0);
    });

    it('should track help request', () => {
      const request = helpService.trackHelpRequest('user-1', 'How do I post?');
      expect(request.userId).toBe('user-1');
      expect(request.question).toBe('How do I post?');
    });

    it('should get help statistics', () => {
      helpService.trackHelpRequest('user-1', 'Question 1');
      const stats = helpService.getHelpStats();
      expect(stats.totalRequests).toBeGreaterThan(0);
    });
  });

  describe('Integration Tests', () => {
    it('should provision user and create conversation', async () => {
      const provStatus = await provisioningService.provisionForUser('user-1');
      expect(provStatus.isProvisioned).toBe(true);

      const conv = conversationService.createConversation('user-1');
      expect(conv).toBeDefined();
    });

    it('should handle full conversation flow', async () => {
      // Provision user
      await provisioningService.provisionForUser('user-1');

      // Create conversation
      const conv = conversationService.createConversation('user-1');

      // Process message
      const userMsg = conversationService.processMessage(conv.id, 'user-1', 'Hello');
      expect(userMsg).toBeDefined();

      // Build response
      const response = conversationService.buildResponse(conv.id, 'Hi there!');
      expect(response).toBeDefined();

      // Save to memory
      memoryBridge.syncMemory(conv.id, 'user-1', { topic: 'greeting' });

      // Get history
      const history = conversationService.getConversationHistory(conv.id);
      expect(history.length).toBeGreaterThan(0);
    });

    it('should recommend and track help', () => {
      // Get recommendations
      const products = recommendationBridge.recommendProducts('user-1', {}, 5);
      expect(products.length).toBeGreaterThan(0);

      // Track help request
      const helpReq = helpService.trackHelpRequest('user-1', 'How to buy products?');
      expect(helpReq).toBeDefined();

      // Get stats
      const stats = helpService.getHelpStats();
      expect(stats.totalRequests).toBeGreaterThan(0);
    });

    it('should handle system metrics', () => {
      // Record activities
      systemAIService.recordConversation('user-1');
      systemAIService.recordSearchRequest();
      systemAIService.recordHelpRequest();
      systemAIService.recordRecommendation();

      // Get metrics
      const metrics = systemAIService.getMetrics();
      expect(metrics.dailyConversations).toBeGreaterThan(0);
      expect(metrics.searchRequests).toBeGreaterThan(0);
      expect(metrics.helpRequests).toBeGreaterThan(0);
      expect(metrics.recommendationsGenerated).toBeGreaterThan(0);
    });

    it('should maintain backward compatibility', () => {
      // Ensure existing functionality still works
      const account = systemAIService.createSystemAccount();
      expect(account.isSystemAccount).toBe(true);

      const conv = conversationService.createConversation('user-1');
      expect(conv.status).toBe('active');

      const context = memoryBridge.loadContext('conv-1', 'user-1');
      expect(context).toBeDefined();
    });
  });
});
