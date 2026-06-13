import { db } from '../db';
import {
  accounts,
  journalEntries,
  journalLines,
  transactions,
} from '../../drizzle/schema-business-suite';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export class AccountingService {
  /**
   * Create account
   */
  static async createAccount(userId: string, data: {
    code: string;
    name: string;
    type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
    description?: string;
  }) {
    const account = await db.insert(accounts).values({
      id: uuidv4(),
      userId,
      code: data.code,
      name: data.name,
      type: data.type,
      description: data.description,
      balance: '0',
    }).returning();

    return account[0];
  }

  /**
   * Get chart of accounts
   */
  static async getChartOfAccounts(userId: string) {
    const results = await db.select()
      .from(accounts)
      .where(eq(accounts.userId, userId))
      .orderBy(accounts.code);

    return results;
  }

  /**
   * Get account by code
   */
  static async getAccountByCode(userId: string, code: string) {
    const result = await db.select()
      .from(accounts)
      .where(
        and(
          eq(accounts.userId, userId),
          eq(accounts.code, code)
        )
      );

    return result[0] || null;
  }

  /**
   * Create journal entry
   */
  static async createJournalEntry(userId: string, data: {
    date: Date;
    description: string;
    reference?: string;
    lines: Array<{
      accountCode: string;
      debit: number;
      credit: number;
      description?: string;
    }>;
  }) {
    // Validate debits equal credits
    const totalDebit = data.lines.reduce((sum, line) => sum + line.debit, 0);
    const totalCredit = data.lines.reduce((sum, line) => sum + line.credit, 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new Error('Journal entry must balance: debits must equal credits');
    }

    // Create journal entry
    const entry = await db.insert(journalEntries).values({
      id: uuidv4(),
      userId,
      date: data.date,
      description: data.description,
      reference: data.reference,
      totalDebit: totalDebit.toString(),
      totalCredit: totalCredit.toString(),
      status: 'draft',
    }).returning();

    // Create journal lines
    for (const line of data.lines) {
      const account = await this.getAccountByCode(userId, line.accountCode);
      if (!account) throw new Error(`Account ${line.accountCode} not found`);

      await db.insert(journalLines).values({
        id: uuidv4(),
        journalEntryId: entry[0].id,
        accountId: account.id,
        debit: line.debit.toString(),
        credit: line.credit.toString(),
        description: line.description,
      });
    }

    return entry[0];
  }

  /**
   * Post journal entry
   */
  static async postJournalEntry(entryId: string) {
    const entry = await db.select()
      .from(journalEntries)
      .where(eq(journalEntries.id, entryId));

    if (!entry[0]) throw new Error('Journal entry not found');
    if (entry[0].status === 'posted') throw new Error('Journal entry already posted');

    // Get journal lines
    const lines = await db.select()
      .from(journalLines)
      .where(eq(journalLines.journalEntryId, entryId));

    // Update account balances
    for (const line of lines) {
      const account = await db.select()
        .from(accounts)
        .where(eq(accounts.id, line.accountId));

      if (account[0]) {
        const currentBalance = parseFloat(account[0].balance || '0');
        const debit = parseFloat(line.debit || '0');
        const credit = parseFloat(line.credit || '0');
        const newBalance = currentBalance + debit - credit;

        await db.update(accounts)
          .set({ balance: newBalance.toString() })
          .where(eq(accounts.id, line.accountId));
      }
    }

    // Mark entry as posted
    await db.update(journalEntries)
      .set({ status: 'posted' })
      .where(eq(journalEntries.id, entryId));

    return { success: true };
  }

  /**
   * Record transaction
   */
  static async recordTransaction(userId: string, data: {
    type: 'income' | 'expense' | 'transfer';
    amount: number;
    description: string;
    category?: string;
    date: Date;
    reference?: string;
  }) {
    const transaction = await db.insert(transactions).values({
      id: uuidv4(),
      userId,
      type: data.type,
      amount: data.amount.toString(),
      description: data.description,
      category: data.category,
      date: data.date,
      reference: data.reference,
    }).returning();

    return transaction[0];
  }

  /**
   * Get transactions
   */
  static async getTransactions(userId: string, startDate?: Date, endDate?: Date, limit = 100) {
    let query = db.select()
      .from(transactions)
      .where(eq(transactions.userId, userId));

    if (startDate && endDate) {
      query = query.where(
        and(
          gte(transactions.date, startDate),
          lte(transactions.date, endDate)
        )
      );
    }

    const results = await query
      .limit(limit)
      .orderBy(desc(transactions.date));

    return results;
  }

  /**
   * Generate Profit & Loss report
   */
  static async generateProfitAndLoss(userId: string, startDate: Date, endDate: Date) {
    const revenueAccounts = await db.select()
      .from(accounts)
      .where(
        and(
          eq(accounts.userId, userId),
          eq(accounts.type, 'revenue')
        )
      );

    const expenseAccounts = await db.select()
      .from(accounts)
      .where(
        and(
          eq(accounts.userId, userId),
          eq(accounts.type, 'expense')
        )
      );

    const totalRevenue = revenueAccounts.reduce((sum: number, acc: any) => sum + parseFloat(acc.balance || '0'), 0);
    const totalExpense = expenseAccounts.reduce((sum: number, acc: any) => sum + parseFloat(acc.balance || '0'), 0);
    const netIncome = totalRevenue - totalExpense;

    return {
      period: { startDate, endDate },
      revenue: {
        accounts: revenueAccounts,
        total: totalRevenue,
      },
      expenses: {
        accounts: expenseAccounts,
        total: totalExpense,
      },
      netIncome,
    };
  }

  /**
   * Generate Balance Sheet
   */
  static async generateBalanceSheet(userId: string) {
    const assetAccounts = await db.select()
      .from(accounts)
      .where(
        and(
          eq(accounts.userId, userId),
          eq(accounts.type, 'asset')
        )
      );

    const liabilityAccounts = await db.select()
      .from(accounts)
      .where(
        and(
          eq(accounts.userId, userId),
          eq(accounts.type, 'liability')
        )
      );

    const equityAccounts = await db.select()
      .from(accounts)
      .where(
        and(
          eq(accounts.userId, userId),
          eq(accounts.type, 'equity')
        )
      );

    const totalAssets = assetAccounts.reduce((sum: number, acc: any) => sum + parseFloat(acc.balance || '0'), 0);
    const totalLiabilities = liabilityAccounts.reduce((sum: number, acc: any) => sum + parseFloat(acc.balance || '0'), 0);
    const totalEquity = equityAccounts.reduce((sum: number, acc: any) => sum + parseFloat(acc.balance || '0'), 0);

    return {
      assets: {
        accounts: assetAccounts,
        total: totalAssets,
      },
      liabilities: {
        accounts: liabilityAccounts,
        total: totalLiabilities,
      },
      equity: {
        accounts: equityAccounts,
        total: totalEquity,
      },
      totalLiabilitiesAndEquity: totalLiabilities + totalEquity,
    };
  }

  /**
   * Get account balance
   */
  static async getAccountBalance(accountId: string) {
    const account = await db.select()
      .from(accounts)
      .where(eq(accounts.id, accountId));

    return account[0] ? parseFloat(account[0].balance || '0') : 0;
  }

  /**
   * Get trial balance
   */
  static async getTrialBalance(userId: string) {
    const allAccounts = await db.select()
      .from(accounts)
      .where(eq(accounts.userId, userId));

    const totalDebits = allAccounts.reduce((sum: number, acc: any) => {
      const balance = parseFloat(acc.balance || '0');
      return sum + (balance > 0 ? balance : 0);
    }, 0);

    const totalCredits = allAccounts.reduce((sum: number, acc: any) => {
      const balance = parseFloat(acc.balance || '0');
      return sum + (balance < 0 ? Math.abs(balance) : 0);
    }, 0);

    return {
      accounts: allAccounts,
      totalDebits,
      totalCredits,
      balanced: Math.abs(totalDebits - totalCredits) < 0.01,
    };
  }
}
