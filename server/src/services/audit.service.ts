import { db } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { AuditLog } from '../types/index.js';

export class AuditService {
  static async log(
    entityType: 'ORDER' | 'WEBHOOK' | 'RECONCILIATION' | 'SYSTEM' | 'AI_AGENT',
    entityId: string,
    action: string,
    actor: 'SYSTEM' | 'PAYPAL_WEBHOOK' | 'MERCHANT_ADMIN' | 'AI_COPILOT',
    details: Record<string, any>
  ): Promise<AuditLog> {
    const id = uuidv4();
    const createdAt = new Date().toISOString();

    const sql = `
      INSERT INTO audit_logs (id, entity_type, entity_id, action, actor, details, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `;

    await db.query(sql, [id, entityType, entityId, action, actor, details, createdAt]);

    return {
      id,
      entity_type: entityType,
      entity_id: entityId,
      action,
      actor,
      details,
      created_at: createdAt,
    };
  }

  static async getLogsForEntity(entityId: string): Promise<AuditLog[]> {
    const sql = `
      SELECT * FROM audit_logs
      WHERE entity_id = $1
      ORDER BY created_at DESC
    `;
    return db.query<AuditLog>(sql, [entityId]);
  }

  static async getRecentLogs(limit: number = 50): Promise<AuditLog[]> {
    const sql = `
      SELECT * FROM audit_logs
      ORDER BY created_at DESC
      LIMIT $1
    `;
    return db.query<AuditLog>(sql, [limit]);
  }
}
