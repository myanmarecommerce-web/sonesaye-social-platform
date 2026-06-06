import { Server, Socket } from 'socket.io';
import { ReactionService } from '../services/reaction.service';

/**
 * Register reaction event handlers
 */
export function registerReactionHandlers(io: Server, socket: Socket, reactionService: ReactionService): void {
  /**
   * Handle reaction.add event
   */
  socket.on('reaction.add', async (payload: any, callback?: (response: any) => void) => {
    try {
      const { conversationId, messageId, reactionType } = payload;
      const userId = socket.data?.userId;

      if (!userId) {
        callback?.({ success: false, error: 'Unauthorized' });
        return;
      }

      if (!conversationId || !messageId || !reactionType) {
        callback?.({ success: false, error: 'Missing required fields' });
        return;
      }

      const result = await reactionService.addReaction(conversationId, messageId, reactionType, userId);

      callback?.({
        success: result.success,
        broadcast: result.broadcast,
        error: result.error,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error handling reaction.add:', error);
      callback?.({ success: false, error: 'Failed to add reaction' });
    }
  });

  /**
   * Handle reaction.remove event
   */
  socket.on('reaction.remove', async (payload: any, callback?: (response: any) => void) => {
    try {
      const { conversationId, messageId, reactionType } = payload;
      const userId = socket.data?.userId;

      if (!userId) {
        callback?.({ success: false, error: 'Unauthorized' });
        return;
      }

      if (!conversationId || !messageId || !reactionType) {
        callback?.({ success: false, error: 'Missing required fields' });
        return;
      }

      const result = await reactionService.removeReaction(conversationId, messageId, reactionType, userId);

      callback?.({
        success: result.success,
        broadcast: result.broadcast,
        error: result.error,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error handling reaction.remove:', error);
      callback?.({ success: false, error: 'Failed to remove reaction' });
    }
  });

  /**
   * Handle reaction.get event
   */
  socket.on('reaction.get', async (payload: any, callback?: (response: any) => void) => {
    try {
      const { messageId } = payload;

      if (!messageId) {
        callback?.({ success: false, error: 'Missing messageId' });
        return;
      }

      const reactions = await reactionService.getReactions(messageId);

      callback?.({
        success: true,
        data: reactions,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error handling reaction.get:', error);
      callback?.({ success: false, error: 'Failed to get reactions' });
    }
  });
}

/**
 * Broadcast reaction created event
 */
export function broadcastReactionCreated(
  io: Server,
  conversationId: string,
  messageId: string,
  reactionType: string,
  userId: string,
): void {
  try {
    io.to(`conversation:${conversationId}`).emit('reaction.created', {
      conversationId,
      messageId,
      reactionType,
      userId,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error broadcasting reaction created:', error);
  }
}

/**
 * Broadcast reaction removed event
 */
export function broadcastReactionRemoved(
  io: Server,
  conversationId: string,
  messageId: string,
  reactionType: string,
  userId: string,
): void {
  try {
    io.to(`conversation:${conversationId}`).emit('reaction.removed', {
      conversationId,
      messageId,
      reactionType,
      userId,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error broadcasting reaction removed:', error);
  }
}
