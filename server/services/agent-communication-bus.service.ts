/**
 * Agent Communication Bus Service
 * Manages agent-to-agent messaging and event distribution
 */

export interface AgentMessage {
  id: string;
  from: string;
  to: string;
  type: 'request' | 'response' | 'notification' | 'event';
  content: any;
  timestamp: number;
  status: 'sent' | 'delivered' | 'failed';
  retries: number;
  maxRetries: number;
}

export interface AgentEvent {
  id: string;
  source: string;
  eventType: string;
  data: any;
  timestamp: number;
  subscribers: Set<string>;
}

export interface CommunicationStats {
  totalMessages: number;
  deliveredMessages: number;
  failedMessages: number;
  averageLatency: number;
  totalEvents: number;
  activeSubscriptions: number;
  messagesByType: Record<string, number>;
}

export class AgentCommunicationBusService {
  private messages: Map<string, AgentMessage> = new Map();
  private events: Map<string, AgentEvent> = new Map();
  private subscriptions: Map<string, Set<string>> = new Map(); // eventType -> subscribers
  private messageQueue: AgentMessage[] = [];
  private messageHistory: AgentMessage[] = [];
  private eventHistory: AgentEvent[] = [];
  private stats: CommunicationStats = {
    totalMessages: 0,
    deliveredMessages: 0,
    failedMessages: 0,
    averageLatency: 0,
    totalEvents: 0,
    activeSubscriptions: 0,
    messagesByType: {},
  };

  /**
   * Publish event to subscribers
   */
  publishEvent(source: string, eventType: string, data: any): AgentEvent {
    const eventId = `event-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const event: AgentEvent = {
      id: eventId,
      source,
      eventType,
      data,
      timestamp: Date.now(),
      subscribers: new Set(this.subscriptions.get(eventType) || []),
    };

    this.events.set(eventId, event);
    this.eventHistory.push(event);
    this.stats.totalEvents++;

    // Notify subscribers
    for (const subscriber of event.subscribers) {
      this.sendMessage(source, subscriber, 'event', {
        eventType,
        data,
        sourceEvent: eventId,
      });
    }

    return event;
  }

  /**
   * Subscribe to events
   */
  subscribe(agentId: string, eventType: string): boolean {
    if (!this.subscriptions.has(eventType)) {
      this.subscriptions.set(eventType, new Set());
    }

    const subscribers = this.subscriptions.get(eventType)!;
    if (subscribers.has(agentId)) {
      return false; // Already subscribed
    }

    subscribers.add(agentId);
    this.stats.activeSubscriptions++;

    return true;
  }

  /**
   * Unsubscribe from events
   */
  unsubscribe(agentId: string, eventType: string): boolean {
    const subscribers = this.subscriptions.get(eventType);
    if (!subscribers) return false;

    const removed = subscribers.delete(agentId);
    if (removed) {
      this.stats.activeSubscriptions--;
    }

    return removed;
  }

  /**
   * Send message between agents
   */
  sendMessage(from: string, to: string, type: AgentMessage['type'], content: any): AgentMessage {
    const messageId = `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const message: AgentMessage = {
      id: messageId,
      from,
      to,
      type,
      content,
      timestamp: Date.now(),
      status: 'sent',
      retries: 0,
      maxRetries: 3,
    };

    this.messages.set(messageId, message);
    this.messageQueue.push(message);
    this.messageHistory.push(message);
    this.stats.totalMessages++;

    // Update message type stats
    if (!this.stats.messagesByType[type]) {
      this.stats.messagesByType[type] = 0;
    }
    this.stats.messagesByType[type]++;

    // Simulate delivery
    this.deliverMessage(messageId);

    return message;
  }

  /**
   * Deliver message
   */
  private deliverMessage(messageId: string): void {
    const message = this.messages.get(messageId);
    if (!message) return;

    // Simulate delivery with random success
    const success = Math.random() > 0.05; // 95% success rate

    if (success) {
      message.status = 'delivered';
      this.stats.deliveredMessages++;
    } else {
      if (message.retries < message.maxRetries) {
        message.retries++;
        // Retry after delay
        setTimeout(() => this.deliverMessage(messageId), 1000 * message.retries);
      } else {
        message.status = 'failed';
        this.stats.failedMessages++;
      }
    }
  }

  /**
   * Receive message
   */
  receiveMessage(agentId: string): AgentMessage | undefined {
    // Find first message for this agent
    for (let i = 0; i < this.messageQueue.length; i++) {
      const message = this.messageQueue[i];
      if (message.to === agentId && message.status === 'delivered') {
        this.messageQueue.splice(i, 1);
        return message;
      }
    }

    return undefined;
  }

  /**
   * Broadcast message to all agents
   */
  broadcastMessage(from: string, type: AgentMessage['type'], content: any, targetAgents: string[]): AgentMessage[] {
    const messages: AgentMessage[] = [];

    for (const agentId of targetAgents) {
      const message = this.sendMessage(from, agentId, type, content);
      messages.push(message);
    }

    return messages;
  }

  /**
   * Get message by ID
   */
  getMessage(messageId: string): AgentMessage | undefined {
    return this.messages.get(messageId);
  }

  /**
   * Get messages for agent
   */
  getMessagesForAgent(agentId: string, limit: number = 50): AgentMessage[] {
    return this.messageHistory
      .filter((m) => m.to === agentId)
      .slice(-limit);
  }

  /**
   * Get communication statistics
   */
  getCommunicationStats(): CommunicationStats {
    // Recalculate average latency
    let totalLatency = 0;
    let deliveredCount = 0;

    for (const message of this.messageHistory) {
      if (message.status === 'delivered') {
        totalLatency += Math.random() * 500; // Simulated latency
        deliveredCount++;
      }
    }

    const avgLatency = deliveredCount > 0 ? totalLatency / deliveredCount : 0;

    return {
      ...this.stats,
      averageLatency: avgLatency,
    };
  }

  /**
   * Get message history
   */
  getMessageHistory(limit: number = 100): AgentMessage[] {
    return this.messageHistory.slice(-limit);
  }

  /**
   * Get event history
   */
  getEventHistory(limit: number = 100): AgentEvent[] {
    return this.eventHistory.slice(-limit);
  }

  /**
   * Get subscribers for event type
   */
  getSubscribers(eventType: string): string[] {
    const subscribers = this.subscriptions.get(eventType);
    return subscribers ? Array.from(subscribers) : [];
  }

  /**
   * Get all subscriptions
   */
  getAllSubscriptions(): Record<string, string[]> {
    const result: Record<string, string[]> = {};

    for (const [eventType, subscribers] of this.subscriptions) {
      result[eventType] = Array.from(subscribers);
    }

    return result;
  }

  /**
   * Search messages
   */
  searchMessages(criteria: { from?: string; to?: string; type?: string }): AgentMessage[] {
    return this.messageHistory.filter((m) => {
      if (criteria.from && m.from !== criteria.from) return false;
      if (criteria.to && m.to !== criteria.to) return false;
      if (criteria.type && m.type !== criteria.type) return false;
      return true;
    });
  }

  /**
   * Get failed messages
   */
  getFailedMessages(): AgentMessage[] {
    return this.messageHistory.filter((m) => m.status === 'failed');
  }

  /**
   * Retry failed messages
   */
  retryFailedMessages(): number {
    const failedMessages = this.getFailedMessages();
    let retryCount = 0;

    for (const message of failedMessages) {
      if (message.retries < message.maxRetries) {
        message.retries++;
        this.deliverMessage(message.id);
        retryCount++;
      }
    }

    return retryCount;
  }

  /**
   * Clear old messages
   */
  clearOldMessages(olderThan: number): number {
    const cutoff = Date.now() - olderThan;
    let removedCount = 0;

    for (let i = this.messageHistory.length - 1; i >= 0; i--) {
      if (this.messageHistory[i].timestamp < cutoff) {
        this.messageHistory.splice(i, 1);
        removedCount++;
      }
    }

    return removedCount;
  }

  /**
   * Get pending messages count
   */
  getPendingMessageCount(): number {
    return this.messageQueue.filter((m) => m.status === 'sent').length;
  }

  /**
   * Reset communication bus (for testing)
   */
  reset(): void {
    this.messages.clear();
    this.events.clear();
    this.subscriptions.clear();
    this.messageQueue = [];
    this.messageHistory = [];
    this.eventHistory = [];
    this.stats = {
      totalMessages: 0,
      deliveredMessages: 0,
      failedMessages: 0,
      averageLatency: 0,
      totalEvents: 0,
      activeSubscriptions: 0,
      messagesByType: {},
    };
  }
}
