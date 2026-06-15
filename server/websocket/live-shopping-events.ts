import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { db } from '../db';
import { eq, and } from 'drizzle-orm';
import * as schema from '../../drizzle/schema-marketplace';

/**
 * Live Shopping WebSocket Event Handlers
 * Manages real-time product pinning, purchases, and stock updates
 */

interface WebSocketClient {
  ws: WebSocket;
  userId?: string;
  sessionId?: string;
  isHost?: boolean;
}

interface LiveShoppingEvent {
  type: 'product.pinned' | 'product.unpinned' | 'purchase.completed' | 'stock.updated' | 'overlay.toggled';
  sessionId: string;
  data: Record<string, any>;
  timestamp: number;
}

class LiveShoppingEventManager {
  private wss: WebSocketServer;
  private clients: Map<string, WebSocketClient[]> = new Map();

  constructor(server: Server) {
    this.wss = new WebSocketServer({ server, path: '/ws/live-shopping' });
    this.setupWebSocketServer();
  }

  /**
   * Setup WebSocket server and event handlers
   */
  private setupWebSocketServer() {
    this.wss.on('connection', (ws: WebSocket) => {
      console.log('[Live Shopping WS] New client connected');

      // Handle incoming messages
      ws.on('message', (message: string) => {
        try {
          const event = JSON.parse(message);
          this.handleEvent(ws, event);
        } catch (error) {
          console.error('[Live Shopping WS] Error parsing message:', error);
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
        }
      });

      // Handle client disconnect
      ws.on('close', () => {
        this.removeClient(ws);
        console.log('[Live Shopping WS] Client disconnected');
      });

      // Handle errors
      ws.on('error', (error: Error) => {
        console.error('[Live Shopping WS] WebSocket error:', error);
      });
    });
  }

  /**
   * Handle incoming WebSocket events
   */
  private async handleEvent(ws: WebSocket, event: any) {
    const { type, sessionId, userId, isHost, data } = event;

    switch (type) {
      case 'subscribe':
        this.handleSubscribe(ws, sessionId, userId, isHost);
        break;

      case 'product.pinned':
        await this.handleProductPinned(sessionId, data);
        break;

      case 'product.unpinned':
        await this.handleProductUnpinned(sessionId, data);
        break;

      case 'purchase.completed':
        await this.handlePurchaseCompleted(sessionId, data);
        break;

      case 'stock.updated':
        await this.handleStockUpdated(sessionId, data);
        break;

      case 'overlay.toggled':
        await this.handleOverlayToggled(sessionId, data);
        break;

      default:
        console.warn(`[Live Shopping WS] Unknown event type: ${type}`);
    }
  }

  /**
   * Handle client subscription to a session
   */
  private handleSubscribe(ws: WebSocket, sessionId: string, userId: string, isHost: boolean) {
    const client: WebSocketClient = { ws, userId, sessionId, isHost };

    if (!this.clients.has(sessionId)) {
      this.clients.set(sessionId, []);
    }

    this.clients.get(sessionId)!.push(client);

    // Send subscription confirmation
    ws.send(
      JSON.stringify({
        type: 'subscribed',
        sessionId,
        message: 'Successfully subscribed to live shopping events',
      })
    );

    console.log(`[Live Shopping WS] Client subscribed to session ${sessionId}`);
  }

  /**
   * Handle product pinned event
   */
  private async handleProductPinned(sessionId: string, data: any) {
    const event: LiveShoppingEvent = {
      type: 'product.pinned',
      sessionId,
      data,
      timestamp: Date.now(),
    };

    // Broadcast to all clients in the session
    this.broadcastToSession(sessionId, event);

    console.log(`[Live Shopping WS] Product pinned in session ${sessionId}`);
  }

  /**
   * Handle product unpinned event
   */
  private async handleProductUnpinned(sessionId: string, data: any) {
    const event: LiveShoppingEvent = {
      type: 'product.unpinned',
      sessionId,
      data,
      timestamp: Date.now(),
    };

    this.broadcastToSession(sessionId, event);

    console.log(`[Live Shopping WS] Product unpinned in session ${sessionId}`);
  }

  /**
   * Handle purchase completed event
   */
  private async handlePurchaseCompleted(sessionId: string, data: any) {
    const event: LiveShoppingEvent = {
      type: 'purchase.completed',
      sessionId,
      data: {
        ...data,
        purchaseTime: new Date().toISOString(),
      },
      timestamp: Date.now(),
    };

    this.broadcastToSession(sessionId, event);

    console.log(`[Live Shopping WS] Purchase completed in session ${sessionId}`);
  }

  /**
   * Handle stock updated event
   */
  private async handleStockUpdated(sessionId: string, data: any) {
    const event: LiveShoppingEvent = {
      type: 'stock.updated',
      sessionId,
      data: {
        ...data,
        updateTime: new Date().toISOString(),
      },
      timestamp: Date.now(),
    };

    this.broadcastToSession(sessionId, event);

    console.log(`[Live Shopping WS] Stock updated in session ${sessionId}`);
  }

  /**
   * Handle overlay toggled event
   */
  private async handleOverlayToggled(sessionId: string, data: any) {
    const event: LiveShoppingEvent = {
      type: 'overlay.toggled',
      sessionId,
      data,
      timestamp: Date.now(),
    };

    this.broadcastToSession(sessionId, event);

    console.log(`[Live Shopping WS] Overlay toggled in session ${sessionId}`);
  }

  /**
   * Broadcast event to all clients in a session
   */
  private broadcastToSession(sessionId: string, event: LiveShoppingEvent) {
    const clients = this.clients.get(sessionId);

    if (!clients || clients.length === 0) {
      return;
    }

    const message = JSON.stringify(event);

    clients.forEach((client) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(message);
      }
    });
  }

  /**
   * Broadcast event to all hosts in a session
   */
  private broadcastToHosts(sessionId: string, event: LiveShoppingEvent) {
    const clients = this.clients.get(sessionId);

    if (!clients || clients.length === 0) {
      return;
    }

    const message = JSON.stringify(event);

    clients.forEach((client) => {
      if (client.isHost && client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(message);
      }
    });
  }

  /**
   * Remove client from all sessions
   */
  private removeClient(ws: WebSocket) {
    for (const [sessionId, clients] of this.clients.entries()) {
      const index = clients.findIndex((c) => c.ws === ws);
      if (index !== -1) {
        clients.splice(index, 1);
        if (clients.length === 0) {
          this.clients.delete(sessionId);
        }
      }
    }
  }

  /**
   * Get active clients count for a session
   */
  public getActiveClientsCount(sessionId: string): number {
    return this.clients.get(sessionId)?.length || 0;
  }

  /**
   * Get active hosts count for a session
   */
  public getActiveHostsCount(sessionId: string): number {
    return this.clients.get(sessionId)?.filter((c) => c.isHost).length || 0;
  }

  /**
   * Close all connections for a session
   */
  public closeSessionConnections(sessionId: string) {
    const clients = this.clients.get(sessionId);

    if (!clients) {
      return;
    }

    clients.forEach((client) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.close(1000, 'Session ended');
      }
    });

    this.clients.delete(sessionId);
  }
}

export default LiveShoppingEventManager;
