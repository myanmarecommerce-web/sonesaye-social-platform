/**
 * Verification Documents Schema
 * Stores uploaded document metadata and references to verification requests
 */

import {
  pgTable,
  text,
  timestamp,
  varchar,
  integer,
  boolean,
  index,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './schema';
import { verificationRequests } from './schema-business';

// ============================================================================
// ENUMS
// ============================================================================

export const uploadedDocumentStatusEnum = pgEnum('uploaded_document_status', [
  'pending',
  'uploaded',
  'verified',
  'rejected',
  'expired',
]);

export const uploadedDocumentTypeEnum = pgEnum('uploaded_document_type', [
  'business_license',
  'owner_id',
  'tax_certificate',
  'address_proof',
]);

// ============================================================================
// UPLOADED DOCUMENTS TABLE
// ============================================================================

export const uploadedDocuments = pgTable(
  'uploaded_documents',
  {
    id: text('id').primaryKey(),
    
    // User & Verification Request
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    verificationRequestId: text('verification_request_id')
      .notNull()
      .references(() => verificationRequests.id, { onDelete: 'cascade' }),
    
    // Document Information
    documentType: uploadedDocumentTypeEnum('document_type').notNull(),
    fileName: varchar('file_name', { length: 255 }).notNull(),
    mimeType: varchar('mime_type', { length: 100 }).notNull(),
    fileSize: integer('file_size').notNull(), // in bytes
    
    // Storage Reference
    storageKey: varchar('storage_key', { length: 500 }).notNull().unique(),
    storageUrl: text('storage_url').notNull(),
    
    // Document Status
    status: uploadedDocumentStatusEnum('status').default('uploaded'),
    verificationNotes: text('verification_notes'),
    rejectionReason: text('rejection_reason'),
    
    // Metadata
    documentHash: varchar('document_hash', { length: 255 }), // SHA256 hash for integrity
    
    // Timestamps
    uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
    verifiedAt: timestamp('verified_at'),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    userIdIdx: index('idx_uploaded_documents_user_id').on(table.userId),
    verificationRequestIdIdx: index('idx_uploaded_documents_verification_request_id').on(
      table.verificationRequestId,
    ),
    documentTypeIdx: index('idx_uploaded_documents_document_type').on(table.documentType),
    statusIdx: index('idx_uploaded_documents_status').on(table.status),
    storageKeyIdx: index('idx_uploaded_documents_storage_key').on(table.storageKey),
    uploadedAtIdx: index('idx_uploaded_documents_uploaded_at').on(table.uploadedAt),
  }),
);

// ============================================================================
// RELATIONS
// ============================================================================

export const uploadedDocumentsRelations = relations(uploadedDocuments, ({ one }) => ({
  user: one(users, {
    fields: [uploadedDocuments.userId],
    references: [users.id],
  }),
  verificationRequest: one(verificationRequests, {
    fields: [uploadedDocuments.verificationRequestId],
    references: [verificationRequests.id],
  }),
}));

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type UploadedDocument = typeof uploadedDocuments.$inferSelect;
export type InsertUploadedDocument = typeof uploadedDocuments.$inferInsert;
