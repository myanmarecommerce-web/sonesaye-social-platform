import { useEffect, useRef, useCallback, useState } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';

interface WebSocketMessage {
  type: string;
  sessionId: string;
  data?: Record<string, any>;
  timestamp?: number;
}

interface UseLiveShoppingWebSocketOptions {
  sessionId: string;
  isHost?: boolean;
  enabled?: boolean;
  onProductPinned?: (data: any) => void;
  onProductUnpinned?: (data: any) => void;
  onPurchaseCompleted?: (data: any) => void;
  onStockUpdated?: (data: any) => void;
  onOverlayToggled?: (data: any) => void;
  onError?: (error: Error) => void;
}

/**
 * Custom hook for WebSocket connection to live shopping events
 * Handles real-time updates for product pinning, purchases, and stock changes
 */
export function useLiveShoppingWebSocket(options: UseLiveShoppingWebSocketOptions) {
  const {
    sessionId,
    isHost = false,
    enabled = true,
    onProductPinned,
    onProductUnpinned,
    onPurchaseCompleted,
    onStockUpdated,
    onOverlayToggled,
    onError,
  } = options;

  const { user } = useAuth();
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionAttempts, setConnectionAttempts] = useState(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Connect to WebSocket server
   */
  const connect = useCallback(() => {
    if (!enabled || !sessionId || !user) {
      return;
    }

    // Prevent multiple connections
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/live-shopping`;

      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('[Live Shopping WS] Connected');
        setIsConnected(true);
        setConnectionAttempts(0);

        // Send subscription message
        ws.send(
          JSON.stringify({
            type: 'subscribe',
            sessionId,
            userId: user.id,
            isHost,
          })
        );
      };

      ws.onmessage = (event: MessageEvent) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          handleMessage(message);
        } catch (error) {
          console.error('[Live Shopping WS] Error parsing message:', error);
        }
      };

      ws.onerror = (error: Event) => {
        console.error('[Live Shopping WS] Error:', error);
        setIsConnected(false);
        onError?.(new Error('WebSocket error'));
      };

      ws.onclose = () => {
        console.log('[Live Shopping WS] Disconnected');
        setIsConnected(false);
        wsRef.current = null;

        // Attempt to reconnect with exponential backoff
        if (enabled && connectionAttempts < 5) {
          const delay = Math.min(1000 * Math.pow(2, connectionAttempts), 30000);
          reconnectTimeoutRef.current = setTimeout(() => {
            setConnectionAttempts((prev) => prev + 1);
            connect();
          }, delay);
        }
      };

      wsRef.current = ws;
    } catch (error) {
      console.error('[Live Shopping WS] Connection error:', error);
      onError?.(error instanceof Error ? error : new Error('Unknown connection error'));
    }
  }, [enabled, sessionId, user, isHost, onError]);

  /**
   * Handle incoming WebSocket messages
   */
  const handleMessage = useCallback(
    (message: WebSocketMessage) => {
      switch (message.type) {
        case 'subscribed':
          console.log('[Live Shopping WS] Subscription confirmed');
          break;

        case 'product.pinned':
          onProductPinned?.(message.data);
          break;

        case 'product.unpinned':
          onProductUnpinned?.(message.data);
          break;

        case 'purchase.completed':
          onPurchaseCompleted?.(message.data);
          break;

        case 'stock.updated':
          onStockUpdated?.(message.data);
          break;

        case 'overlay.toggled':
          onOverlayToggled?.(message.data);
          break;

        case 'error':
          console.error('[Live Shopping WS] Server error:', message.data);
          onError?.(new Error(message.data?.message || 'Server error'));
          break;

        default:
          console.warn(`[Live Shopping WS] Unknown message type: ${message.type}`);
      }
    },
    [onProductPinned, onProductUnpinned, onPurchaseCompleted, onStockUpdated, onOverlayToggled, onError]
  );

  /**
   * Send event to WebSocket server
   */
  const sendEvent = useCallback(
    (type: string, data: Record<string, any>) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        console.warn('[Live Shopping WS] WebSocket not connected');
        return;
      }

      wsRef.current.send(
        JSON.stringify({
          type,
          sessionId,
          data,
        })
      );
    },
    [sessionId]
  );

  /**
   * Connect on mount and cleanup on unmount
   */
  useEffect(() => {
    connect();

    return () => {
      // Clear reconnect timeout
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }

      // Close WebSocket connection
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.close(1000, 'Component unmounted');
      }
    };
  }, [connect]);

  return {
    isConnected,
    sendEvent,
    disconnect: () => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
    },
  };
}
