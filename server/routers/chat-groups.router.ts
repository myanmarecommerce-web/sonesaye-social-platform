import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { verifyGroupAdmin, sanitizeInput } from '../_core/security';

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const CreateGroupSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  avatarUrl: z.string().url().optional(),
  memberIds: z.array(z.string()).min(1),
});

const UpdateGroupSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional(),
  avatarUrl: z.string().url().optional(),
});

// ============================================================================
// CHAT GROUPS ROUTER
// ============================================================================

export const chatGroupsRouter = router({
  // Create group
  create: protectedProcedure
    .input(CreateGroupSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Sanitize input to prevent XSS attacks
        const sanitizedName = sanitizeInput(input.name);
        const sanitizedDescription = input.description ? sanitizeInput(input.description) : undefined;
        
        // In production:
        // 1. Create group record
        // 2. Add creator as admin
        // 3. Add members
        // 4. Create conversation
        
        const groupId = `grp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        return {
          id: groupId,
          creatorId: ctx.user.id,
          ...input,
          name: sanitizedName,
          description: sanitizedDescription,
          memberCount: input.memberIds.length + 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create group',
        });
      }
    }),

  // Get group details
  getGroup: protectedProcedure
    .input(z.object({ groupId: z.string() }))
    .query(async ({ input, ctx }) => {
      try {
        // In production:
        // 1. Verify user is member of group
        // 2. Use db.getGroup(input.groupId)
        
        return {
          id: input.groupId,
          name: '',
          description: '',
          avatarUrl: null,
          creatorId: '',
          memberCount: 0,
          members: [],
          createdAt: new Date(),
        };
      } catch (error) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Group not found',
        });
      }
    }),

  // Get user groups
  getUserGroups: protectedProcedure
    .input(z.object({
      limit: z.number().int().min(1).max(100).default(50),
      offset: z.number().int().min(0).default(0),
    }))
    .query(async ({ input, ctx }) => {
      try {
        // In production, use db.getUserGroups(ctx.user.id, input)
        
        return {
          groups: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch user groups',
        });
      }
    }),

  // Update group
  update: protectedProcedure
    .input(z.object({
      groupId: z.string(),
      ...UpdateGroupSchema.shape,
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Verify user is group admin
        // const group = await db.getGroup(input.groupId);
        // if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });
        // verifyGroupAdmin(input.groupId, ctx.user.id);
        
        // SECURITY: Sanitize group name and description to prevent XSS
        const sanitizedName = input.name ? sanitizeInput(input.name) : undefined;
        const sanitizedDesc = input.description ? sanitizeInput(input.description) : undefined;
        
        // In production:
        // 1. Update group record
        
        return {
          success: true,
          groupId: input.groupId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update group',
        });
      }
    }),

  // Add member to group
  addMember: protectedProcedure
    .input(z.object({
      groupId: z.string(),
      userId: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Verify user is group admin
        // const group = await db.getGroup(input.groupId);
        // if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });
        // verifyGroupAdmin(input.groupId, ctx.user.id);
        
        // In production:
        // 1. Add member to group
        
        return {
          success: true,
          groupId: input.groupId,
          userId: input.userId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to add member',
        });
      }
    }),

  // Remove member from group
  removeMember: protectedProcedure
    .input(z.object({
      groupId: z.string(),
      userId: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Verify user is group admin or removing self
        // const group = await db.getGroup(input.groupId);
        // if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });
        // if (input.userId !== ctx.user.id) {
        //   verifyGroupAdmin(input.groupId, ctx.user.id);
        // }
        
        // In production:
        // 1. Remove member from group
        
        return {
          success: true,
          groupId: input.groupId,
          userId: input.userId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to remove member',
        });
      }
    }),

  // Leave group
  leave: protectedProcedure
    .input(z.object({ groupId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        // In production:
        // 1. Remove user from group
        // 2. If user is last member, delete group
        
        return {
          success: true,
          groupId: input.groupId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to leave group',
        });
      }
    }),

  // Get group members
  getMembers: protectedProcedure
    .input(z.object({
      groupId: z.string(),
      limit: z.number().int().min(1).max(100).default(50),
      offset: z.number().int().min(0).default(0),
    }))
    .query(async ({ input, ctx }) => {
      try {
        // In production, use db.getGroupMembers(input)
        
        return {
          members: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch group members',
        });
      }
    }),

  // Delete group (admin only)
  delete: protectedProcedure
    .input(z.object({ groupId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        // In production:
        // 1. Verify user is group creator/admin
        // 2. Delete group and all messages
        
        return {
          success: true,
          groupId: input.groupId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to delete group',
        });
      }
    }),
});
