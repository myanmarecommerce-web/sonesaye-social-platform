import { db } from '../db';
import {
  customers,
  leads,
  customerActivity,
  customerNotes,
} from '../../drizzle/schema-business-suite';
import { eq, and, like, desc, asc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export class CRMService {
  /**
   * Create a new customer
   */
  static async createCustomer(userId: string, data: {
    name: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
    segment?: string;
  }) {
    const customer = await db.insert(customers).values({
      id: uuidv4(),
      userId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      address: data.address,
      city: data.city,
      state: data.state,
      country: data.country,
      postalCode: data.postalCode,
      segment: data.segment,
      totalPurchases: '0',
      totalSpent: '0',
    }).returning();

    return customer[0];
  }

  /**
   * Get customer by ID
   */
  static async getCustomer(customerId: string) {
    const result = await db.select().from(customers).where(eq(customers.id, customerId));
    return result[0] || null;
  }

  /**
   * Search customers
   */
  static async searchCustomers(userId: string, query: string, limit = 20, offset = 0) {
    const results = await db.select()
      .from(customers)
      .where(
        and(
          eq(customers.userId, userId),
          like(customers.name, `%${query}%`)
        )
      )
      .limit(limit)
      .offset(offset)
      .orderBy(desc(customers.totalSpent));

    return results;
  }

  /**
   * Get all customers for a user
   */
  static async getCustomers(userId: string, limit = 50, offset = 0) {
    const results = await db.select()
      .from(customers)
      .where(eq(customers.userId, userId))
      .limit(limit)
      .offset(offset)
      .orderBy(desc(customers.createdAt));

    return results;
  }

  /**
   * Update customer
   */
  static async updateCustomer(customerId: string, data: Partial<{
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
    status: string;
    segment: string;
  }>) {
    const result = await db.update(customers)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, customerId))
      .returning();

    return result[0];
  }

  /**
   * Create a new lead
   */
  static async createLead(userId: string, data: {
    name: string;
    email: string;
    phone?: string;
    company?: string;
    source?: string;
    notes?: string;
  }) {
    const lead = await db.insert(leads).values({
      id: uuidv4(),
      userId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      company: data.company,
      source: data.source,
      notes: data.notes,
      status: 'new',
    }).returning();

    return lead[0];
  }

  /**
   * Get all leads for a user
   */
  static async getLeads(userId: string, limit = 50, offset = 0) {
    const results = await db.select()
      .from(leads)
      .where(eq(leads.userId, userId))
      .limit(limit)
      .offset(offset)
      .orderBy(desc(leads.createdAt));

    return results;
  }

  /**
   * Update lead status
   */
  static async updateLeadStatus(leadId: string, status: string) {
    const result = await db.update(leads)
      .set({
        status,
        updatedAt: new Date(),
      })
      .where(eq(leads.id, leadId))
      .returning();

    return result[0];
  }

  /**
   * Add customer activity
   */
  static async addCustomerActivity(customerId: string, activityType: string, description?: string) {
    const activity = await db.insert(customerActivity).values({
      id: uuidv4(),
      customerId,
      activityType,
      description,
      createdAt: new Date(),
    }).returning();

    return activity[0];
  }

  /**
   * Get customer activity timeline
   */
  static async getCustomerActivity(customerId: string, limit = 50) {
    const results = await db.select()
      .from(customerActivity)
      .where(eq(customerActivity.customerId, customerId))
      .limit(limit)
      .orderBy(desc(customerActivity.createdAt));

    return results;
  }

  /**
   * Add customer note
   */
  static async addCustomerNote(customerId: string, content: string, createdBy: string) {
    const note = await db.insert(customerNotes).values({
      id: uuidv4(),
      customerId,
      content,
      createdBy,
      createdAt: new Date(),
    }).returning();

    return note[0];
  }

  /**
   * Get customer notes
   */
  static async getCustomerNotes(customerId: string) {
    const results = await db.select()
      .from(customerNotes)
      .where(eq(customerNotes.customerId, customerId))
      .orderBy(desc(customerNotes.createdAt));

    return results;
  }

  /**
   * Get customer analytics
   */
  static async getCustomerAnalytics(userId: string) {
    const results = await db.select()
      .from(customers)
      .where(eq(customers.userId, userId));

    const totalCustomers = results.length;
    const totalSpent = results.reduce((sum: number, c: any) => sum + parseFloat(c.totalSpent || '0'), 0);
    const averageSpent = totalCustomers > 0 ? totalSpent / totalCustomers : 0;
    const topCustomers = results.sort((a: any, b: any) => parseFloat(b.totalSpent || '0') - parseFloat(a.totalSpent || '0')).slice(0, 10);

    return {
      totalCustomers,
      totalSpent,
      averageSpent,
      topCustomers,
    };
  }

  /**
   * Get customer segmentation
   */
  static async getCustomerSegments(userId: string) {
    const results = await db.select()
      .from(customers)
      .where(eq(customers.userId, userId));

    const segments: Record<string, number> = {};
    results.forEach((c: any) => {
      const segment = c.segment || 'Unclassified';
      segments[segment] = (segments[segment] || 0) + 1;
    });

    return segments;
  }

  /**
   * Convert lead to customer
   */
  static async convertLeadToCustomer(leadId: string, userId: string) {
    const lead = await db.select().from(leads).where(eq(leads.id, leadId));
    if (!lead[0]) throw new Error('Lead not found');

    const customer = await this.createCustomer(userId, {
      name: lead[0].name,
      email: lead[0].email,
      phone: lead[0].phone,
      segment: 'New',
    });

    await this.updateLeadStatus(leadId, 'converted');
    return customer;
  }
}
