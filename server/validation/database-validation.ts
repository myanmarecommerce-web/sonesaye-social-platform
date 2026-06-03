/**
 * Database Validation Script
 * Verifies all verification-related tables, indexes, foreign keys, and constraints
 */

import { getDb } from '../db';
import { sql } from 'drizzle-orm';

interface ValidationResult {
  tableName: string;
  exists: boolean;
  columnCount: number;
  hasIndexes: boolean;
  hasForeignKeys: boolean;
  constraints: string[];
  errors: string[];
}

interface ValidationReport {
  timestamp: string;
  totalTables: number;
  validTables: number;
  failedTables: number;
  tables: ValidationResult[];
  summary: {
    allTablesExist: boolean;
    allIndexesPresent: boolean;
    allForeignKeysPresent: boolean;
    allConstraintsPresent: boolean;
  };
  recommendations: string[];
}

/**
 * Verify verification_requests table
 */
async function validateVerificationRequestsTable(): Promise<ValidationResult> {
  const errors: string[] = [];
  const constraints: string[] = [];

  try {
    const db = await getDb();
    if (!db) throw new Error('Database not initialized');

    // Check table exists
    const tableCheck = await db.execute(
      sql`SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'verification_requests'
      )`,
    );

    const exists = (tableCheck as any)[0]?.exists || false;

    if (!exists) {
      errors.push('Table does not exist');
      return {
        tableName: 'verification_requests',
        exists: false,
        columnCount: 0,
        hasIndexes: false,
        hasForeignKeys: false,
        constraints,
        errors,
      };
    }

    // Check columns
    const columnCheck = await db.execute(
      sql`SELECT COUNT(*) as count FROM information_schema.columns 
       WHERE table_name = 'verification_requests'`,
    );
    const columnCount = (columnCheck as any)[0]?.count || 0;

    if (columnCount < 10) {
      errors.push(`Expected at least 10 columns, found ${columnCount}`);
    }

    // Check indexes
    const indexCheck = await db.execute(
      sql`SELECT COUNT(*) as count FROM pg_indexes 
       WHERE tablename = 'verification_requests'`,
    );
    const hasIndexes = ((indexCheck as any)[0]?.count || 0) > 0;

    if (!hasIndexes) {
      errors.push('No indexes found on table');
    }

    // Check foreign keys
    const fkCheck = await db.execute(
      sql`SELECT constraint_name FROM information_schema.table_constraints 
       WHERE table_name = 'verification_requests' AND constraint_type = 'FOREIGN KEY'`,
    );
    const hasForeignKeys = (fkCheck as any[]).length > 0;

    if (!hasForeignKeys) {
      errors.push('No foreign keys found on table');
    }

    // Check constraints
    const constraintCheck = await db.execute(
      sql`SELECT constraint_name, constraint_type FROM information_schema.table_constraints 
       WHERE table_name = 'verification_requests'`,
    );

    (constraintCheck as any[]).forEach((row: any) => {
      constraints.push(`${row.constraint_name} (${row.constraint_type})`);
    });

    return {
      tableName: 'verification_requests',
      exists,
      columnCount,
      hasIndexes,
      hasForeignKeys,
      constraints,
      errors,
    };
  } catch (error) {
    return {
      tableName: 'verification_requests',
      exists: false,
      columnCount: 0,
      hasIndexes: false,
      hasForeignKeys: false,
      constraints,
      errors: [String(error)],
    };
  }
}

/**
 * Verify uploaded_documents table
 */
async function validateUploadedDocumentsTable(): Promise<ValidationResult> {
  const errors: string[] = [];
  const constraints: string[] = [];

  try {
    const db = await getDb();
    if (!db) throw new Error('Database not initialized');

    const tableCheck = await db.execute(
      sql`SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'uploaded_documents'
      )`,
    );

    const exists = (tableCheck as any)[0]?.exists || false;

    if (!exists) {
      errors.push('Table does not exist');
      return {
        tableName: 'uploaded_documents',
        exists: false,
        columnCount: 0,
        hasIndexes: false,
        hasForeignKeys: false,
        constraints,
        errors,
      };
    }

    const columnCheck = await db.execute(
      sql`SELECT COUNT(*) as count FROM information_schema.columns 
       WHERE table_name = 'uploaded_documents'`,
    );
    const columnCount = (columnCheck as any)[0]?.count || 0;

    if (columnCount < 10) {
      errors.push(`Expected at least 10 columns, found ${columnCount}`);
    }

    const indexCheck = await db.execute(
      sql`SELECT COUNT(*) as count FROM pg_indexes 
       WHERE tablename = 'uploaded_documents'`,
    );
    const hasIndexes = ((indexCheck as any)[0]?.count || 0) > 0;

    if (!hasIndexes) {
      errors.push('No indexes found on table');
    }

    const fkCheck = await db.execute(
      sql`SELECT constraint_name FROM information_schema.table_constraints 
       WHERE table_name = 'uploaded_documents' AND constraint_type = 'FOREIGN KEY'`,
    );
    const hasForeignKeys = (fkCheck as any[]).length > 0;

    if (!hasForeignKeys) {
      errors.push('No foreign keys found on table');
    }

    const constraintCheck = await db.execute(
      sql`SELECT constraint_name, constraint_type FROM information_schema.table_constraints 
       WHERE table_name = 'uploaded_documents'`,
    );

    (constraintCheck as any[]).forEach((row: any) => {
      constraints.push(`${row.constraint_name} (${row.constraint_type})`);
    });

    return {
      tableName: 'uploaded_documents',
      exists,
      columnCount,
      hasIndexes,
      hasForeignKeys,
      constraints,
      errors,
    };
  } catch (error) {
    return {
      tableName: 'uploaded_documents',
      exists: false,
      columnCount: 0,
      hasIndexes: false,
      hasForeignKeys: false,
      constraints,
      errors: [String(error)],
    };
  }
}

/**
 * Verify verification_audit_logs table
 */
async function validateVerificationAuditLogsTable(): Promise<ValidationResult> {
  const errors: string[] = [];
  const constraints: string[] = [];

  try {
    const db = await getDb();
    if (!db) throw new Error('Database not initialized');

    const tableCheck = await db.execute(
      sql`SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'verification_audit_logs'
      )`,
    );

    const exists = (tableCheck as any)[0]?.exists || false;

    if (!exists) {
      errors.push('Table does not exist');
      return {
        tableName: 'verification_audit_logs',
        exists: false,
        columnCount: 0,
        hasIndexes: false,
        hasForeignKeys: false,
        constraints,
        errors,
      };
    }

    const columnCheck = await db.execute(
      sql`SELECT COUNT(*) as count FROM information_schema.columns 
       WHERE table_name = 'verification_audit_logs'`,
    );
    const columnCount = (columnCheck as any)[0]?.count || 0;

    if (columnCount < 8) {
      errors.push(`Expected at least 8 columns, found ${columnCount}`);
    }

    const indexCheck = await db.execute(
      sql`SELECT COUNT(*) as count FROM pg_indexes 
       WHERE tablename = 'verification_audit_logs'`,
    );
    const hasIndexes = ((indexCheck as any)[0]?.count || 0) > 0;

    const fkCheck = await db.execute(
      sql`SELECT constraint_name FROM information_schema.table_constraints 
       WHERE table_name = 'verification_audit_logs' AND constraint_type = 'FOREIGN KEY'`,
    );
    const hasForeignKeys = (fkCheck as any[]).length > 0;

    const constraintCheck = await db.execute(
      sql`SELECT constraint_name, constraint_type FROM information_schema.table_constraints 
       WHERE table_name = 'verification_audit_logs'`,
    );

    (constraintCheck as any[]).forEach((row: any) => {
      constraints.push(`${row.constraint_name} (${row.constraint_type})`);
    });

    return {
      tableName: 'verification_audit_logs',
      exists,
      columnCount,
      hasIndexes,
      hasForeignKeys,
      constraints,
      errors,
    };
  } catch (error) {
    return {
      tableName: 'verification_audit_logs',
      exists: false,
      columnCount: 0,
      hasIndexes: false,
      hasForeignKeys: false,
      constraints,
      errors: [String(error)],
    };
  }
}

/**
 * Run all database validations
 */
export async function validateDatabase(): Promise<ValidationReport> {
  const tables: ValidationResult[] = [];

  // Validate each table
  tables.push(await validateVerificationRequestsTable());
  tables.push(await validateUploadedDocumentsTable());
  tables.push(await validateVerificationAuditLogsTable());

  const validTables = tables.filter((t) => t.exists && t.errors.length === 0).length;
  const failedTables = tables.length - validTables;

  const recommendations: string[] = [];

  // Generate recommendations
  if (failedTables > 0) {
    recommendations.push('Execute pending database migrations to create missing tables');
  }

  tables.forEach((table) => {
    if (!table.hasIndexes) {
      recommendations.push(`Add indexes to ${table.tableName} for performance`);
    }
    if (!table.hasForeignKeys) {
      recommendations.push(`Add foreign key constraints to ${table.tableName}`);
    }
  });

  return {
    timestamp: new Date().toISOString(),
    totalTables: tables.length,
    validTables,
    failedTables,
    tables,
    summary: {
      allTablesExist: tables.every((t) => t.exists),
      allIndexesPresent: tables.every((t) => t.hasIndexes),
      allForeignKeysPresent: tables.every((t) => t.hasForeignKeys),
      allConstraintsPresent: tables.every((t) => t.constraints.length > 0),
    },
    recommendations,
  };
}

/**
 * Format validation report for display
 */
export function formatValidationReport(report: ValidationReport): string {
  let output = `\n${'='.repeat(80)}\n`;
  output += `DATABASE VALIDATION REPORT\n`;
  output += `Timestamp: ${report.timestamp}\n`;
  output += `${'='.repeat(80)}\n\n`;

  output += `SUMMARY:\n`;
  output += `- Total Tables: ${report.totalTables}\n`;
  output += `- Valid Tables: ${report.validTables}\n`;
  output += `- Failed Tables: ${report.failedTables}\n`;
  output += `- All Tables Exist: ${report.summary.allTablesExist ? '✓' : '✗'}\n`;
  output += `- All Indexes Present: ${report.summary.allIndexesPresent ? '✓' : '✗'}\n`;
  output += `- All Foreign Keys Present: ${report.summary.allForeignKeysPresent ? '✓' : '✗'}\n`;
  output += `- All Constraints Present: ${report.summary.allConstraintsPresent ? '✓' : '✗'}\n\n`;

  output += `TABLE DETAILS:\n`;
  report.tables.forEach((table) => {
    output += `\n${table.tableName}:\n`;
    output += `  Exists: ${table.exists ? '✓' : '✗'}\n`;
    output += `  Columns: ${table.columnCount}\n`;
    output += `  Indexes: ${table.hasIndexes ? '✓' : '✗'}\n`;
    output += `  Foreign Keys: ${table.hasForeignKeys ? '✓' : '✗'}\n`;

    if (table.constraints.length > 0) {
      output += `  Constraints:\n`;
      table.constraints.forEach((c) => {
        output += `    - ${c}\n`;
      });
    }

    if (table.errors.length > 0) {
      output += `  Errors:\n`;
      table.errors.forEach((e) => {
        output += `    - ${e}\n`;
      });
    }
  });

  if (report.recommendations.length > 0) {
    output += `\nRECOMMENDATIONS:\n`;
    report.recommendations.forEach((r) => {
      output += `- ${r}\n`;
    });
  }

  output += `\n${'='.repeat(80)}\n`;

  return output;
}
