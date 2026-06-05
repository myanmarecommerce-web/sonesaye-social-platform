/**
 * Socket.IO Room Management Service
 * Handles joining/leaving rooms and room operations
 */

import type { Socket, Server as SocketIOServer } from 'socket.io';

export interface RoomInfo {
  name: string;
  memberCount: number;
  members: string[];
}

/**
 * Room naming conventions
 */
export const ROOM_PREFIXES = {
  USER: 'user:',
  CONVERSATION: 'conversation:',
  PRESENCE: 'presence:',
  TYPING: 'typing:',
  NOTIFICATION: 'notification:',
} as const;

/**
 * Generate user room name
 */
export function getUserRoom(userId: string): string {
  return `${ROOM_PREFIXES.USER}${userId}`;
}

/**
 * Generate conversation room name
 */
export function getConversationRoom(conversationId: string): string {
  return `${ROOM_PREFIXES.CONVERSATION}${conversationId}`;
}

/**
 * Generate presence room name
 */
export function getPresenceRoom(status: 'online' | 'away' | 'busy' | 'offline'): string {
  return `${ROOM_PREFIXES.PRESENCE}${status}`;
}

/**
 * Generate typing room name
 */
export function getTypingRoom(conversationId: string): string {
  return `${ROOM_PREFIXES.TYPING}${conversationId}`;
}

/**
 * Generate notification room name
 */
export function getNotificationRoom(userId: string): string {
  return `${ROOM_PREFIXES.NOTIFICATION}${userId}`;
}

/**
 * Join user room
 */
export function joinUserRoom(socket: Socket, userId: string): void {
  const room = getUserRoom(userId);
  socket.join(room);
  console.log(`[Socket.IO Rooms] Socket ${socket.id} joined room ${room}`);
}

/**
 * Leave user room
 */
export function leaveUserRoom(socket: Socket, userId: string): void {
  const room = getUserRoom(userId);
  socket.leave(room);
  console.log(`[Socket.IO Rooms] Socket ${socket.id} left room ${room}`);
}

/**
 * Join conversation room
 */
export function joinConversationRoom(socket: Socket, conversationId: string): void {
  const room = getConversationRoom(conversationId);
  socket.join(room);
  console.log(`[Socket.IO Rooms] Socket ${socket.id} joined room ${room}`);
}

/**
 * Leave conversation room
 */
export function leaveConversationRoom(socket: Socket, conversationId: string): void {
  const room = getConversationRoom(conversationId);
  socket.leave(room);
  console.log(`[Socket.IO Rooms] Socket ${socket.id} left room ${room}`);
}

/**
 * Join presence room
 */
export function joinPresenceRoom(
  socket: Socket,
  status: 'online' | 'away' | 'busy' | 'offline'
): void {
  const room = getPresenceRoom(status);
  socket.join(room);
  console.log(`[Socket.IO Rooms] Socket ${socket.id} joined room ${room}`);
}

/**
 * Leave presence room
 */
export function leavePresenceRoom(
  socket: Socket,
  status: 'online' | 'away' | 'busy' | 'offline'
): void {
  const room = getPresenceRoom(status);
  socket.leave(room);
  console.log(`[Socket.IO Rooms] Socket ${socket.id} left room ${room}`);
}

/**
 * Join typing room
 */
export function joinTypingRoom(socket: Socket, conversationId: string): void {
  const room = getTypingRoom(conversationId);
  socket.join(room);
  console.log(`[Socket.IO Rooms] Socket ${socket.id} joined room ${room}`);
}

/**
 * Leave typing room
 */
export function leaveTypingRoom(socket: Socket, conversationId: string): void {
  const room = getTypingRoom(conversationId);
  socket.leave(room);
  console.log(`[Socket.IO Rooms] Socket ${socket.id} left room ${room}`);
}

/**
 * Join notification room
 */
export function joinNotificationRoom(socket: Socket, userId: string): void {
  const room = getNotificationRoom(userId);
  socket.join(room);
  console.log(`[Socket.IO Rooms] Socket ${socket.id} joined room ${room}`);
}

/**
 * Leave notification room
 */
export function leaveNotificationRoom(socket: Socket, userId: string): void {
  const room = getNotificationRoom(userId);
  socket.leave(room);
  console.log(`[Socket.IO Rooms] Socket ${socket.id} left room ${room}`);
}

/**
 * Get room info
 */
export async function getRoomInfo(io: SocketIOServer, room: string): Promise<RoomInfo> {
  const sockets = await io.in(room).fetchSockets();
  const members = sockets.map((socket) => socket.data.userId).filter(Boolean);

  return {
    name: room,
    memberCount: members.length,
    members,
  };
}

/**
 * Get all rooms for a socket
 */
export function getSocketRooms(socket: Socket): string[] {
  return Array.from(socket.rooms);
}

/**
 * Leave all rooms except the socket's own room
 */
export function leaveAllRooms(socket: Socket): void {
  const rooms = getSocketRooms(socket);
  rooms.forEach((room) => {
    if (room !== socket.id) {
      socket.leave(room);
      console.log(`[Socket.IO Rooms] Socket ${socket.id} left room ${room}`);
    }
  });
}

/**
 * Broadcast to user room
 */
export function broadcastToUserRoom(
  io: SocketIOServer,
  userId: string,
  event: string,
  data: any
): void {
  const room = getUserRoom(userId);
  io.to(room).emit(event, data);
}

/**
 * Broadcast to conversation room
 */
export function broadcastToConversationRoom(
  io: SocketIOServer,
  conversationId: string,
  event: string,
  data: any
): void {
  const room = getConversationRoom(conversationId);
  io.to(room).emit(event, data);
}

/**
 * Broadcast to presence room
 */
export function broadcastToPresenceRoom(
  io: SocketIOServer,
  status: 'online' | 'away' | 'busy' | 'offline',
  event: string,
  data: any
): void {
  const room = getPresenceRoom(status);
  io.to(room).emit(event, data);
}

/**
 * Broadcast to typing room
 */
export function broadcastToTypingRoom(
  io: SocketIOServer,
  conversationId: string,
  event: string,
  data: any
): void {
  const room = getTypingRoom(conversationId);
  io.to(room).emit(event, data);
}

/**
 * Broadcast to notification room
 */
export function broadcastToNotificationRoom(
  io: SocketIOServer,
  userId: string,
  event: string,
  data: any
): void {
  const room = getNotificationRoom(userId);
  io.to(room).emit(event, data);
}
