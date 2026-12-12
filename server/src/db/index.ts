import { config } from '../config/index.js';
import path from 'path';
import fs from 'fs';

export interface DatabaseClient {
  query<T = any>(sql: string, params?: any[]): Promise<T[]>;
  getOne<T = any>(sql: string, params?: any[]): Promise<T | null>;
  exec(sql: string): Promise<void>;
}

class DatabaseManager implements DatabaseClient {
  private pgPool: any = null;
  private sqliteDb: any = null;
  private initialized: boolean = false;

  async init(): Promise<void> {
    if (this.initialized) return;

    if (config.isPostgres) {
      console.log('🐘 Initializing PostgreSQL connection pool...');
      const { Pool } = await import('pg');
      this.pgPool = new Pool({
        connectionString: config.databaseUrl,
        ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
      });

      // Test connection
      const client = await this.pgPool.connect();
      try {
        console.log('✅ PostgreSQL connected successfully');
      } finally {
        client.release();
      }
    } else {
      console.log('💾 Initializing zero-config persistent storage (node:sqlite)...');
      // Using Node's native built-in DatabaseSync
      const { DatabaseSync } = await import('node:sqlite');
      const dbPath = path.resolve(process.cwd(), 'flowguard.db');
      this.sqliteDb = new DatabaseSync(dbPath);
      // Enable WAL mode for high concurrency
      this.sqliteDb.exec('PRAGMA journal_mode = WAL;');
      this.sqliteDb.exec('PRAGMA foreign_keys = ON;');
      console.log(`✅ SQLite persistent database active at: ${dbPath}`);
    }

    await this.createTables();
    this.initialized = true;
  }

  private async createTables(): Promise<void> {
    const isPg = config.isPostgres;

    if (isPg) {
      // PostgreSQL DDL
      await this.exec(`
        CREATE TABLE IF NOT EXISTS orders (
          id VARCHAR(64) PRIMARY KEY,
          merchant_order_id VARCHAR(128) UNIQUE NOT NULL,
          customer_email VARCHAR(255) NOT NULL,
          amount NUMERIC(10, 2) NOT NULL,
          currency VARCHAR(10) NOT NULL DEFAULT 'USD',
          status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
          paypal_order_id VARCHAR(128),
          paypal_capture_id VARCHAR(128),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS paypal_events (
          id VARCHAR(64) PRIMARY KEY,
          event_id VARCHAR(128) UNIQUE NOT NULL,
          event_type VARCHAR(128) NOT NULL,
          resource_type VARCHAR(64) NOT NULL,
          resource_id VARCHAR(128) NOT NULL,
          summary TEXT NOT NULL,
          raw_payload JSONB NOT NULL,
          raw_headers JSONB NOT NULL,
          signature_status VARCHAR(32) NOT NULL,
          processing_status VARCHAR(32) NOT NULL,
          failure_reason TEXT,
          idempotency_key VARCHAR(128) NOT NULL,
          is_demo BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_paypal_events_event_id ON paypal_events(event_id);
        CREATE INDEX IF NOT EXISTS idx_paypal_events_resource_id ON paypal_events(resource_id);

        CREATE TABLE IF NOT EXISTS reconciliations (
          id VARCHAR(64) PRIMARY KEY,
          order_id VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          paypal_order_id VARCHAR(128),
          paypal_capture_id VARCHAR(128),
          internal_status VARCHAR(32) NOT NULL,
          paypal_status VARCHAR(32),
          internal_amount NUMERIC(10, 2) NOT NULL,
          paypal_amount NUMERIC(10, 2),
          currency VARCHAR(10) NOT NULL DEFAULT 'USD',
          discrepancy_type VARCHAR(64) NOT NULL DEFAULT 'NONE',
          severity VARCHAR(32) NOT NULL DEFAULT 'RESOLVED',
          evidence_summary JSONB NOT NULL,
          resolved_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_reconciliations_order ON reconciliations(order_id);
        CREATE INDEX IF NOT EXISTS idx_reconciliations_type ON reconciliations(discrepancy_type);

        CREATE TABLE IF NOT EXISTS audit_logs (
          id VARCHAR(64) PRIMARY KEY,
          entity_type VARCHAR(64) NOT NULL,
          entity_id VARCHAR(128) NOT NULL,
          action VARCHAR(128) NOT NULL,
          actor VARCHAR(64) NOT NULL,
          details JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_id);

        CREATE TABLE IF NOT EXISTS ai_diagnoses (
          id VARCHAR(64) PRIMARY KEY,
          reconciliation_id VARCHAR(64) NOT NULL REFERENCES reconciliations(id) ON DELETE CASCADE,
          order_id VARCHAR(64) NOT NULL,
          diagnosis_title VARCHAR(255) NOT NULL,
          root_cause_analysis TEXT NOT NULL,
          verified_evidence JSONB NOT NULL,
          recommended_safe_action VARCHAR(64) NOT NULL,
          safe_action_payload JSONB NOT NULL,
          confidence_score NUMERIC(3, 2) NOT NULL,
          provider_model VARCHAR(64) NOT NULL,
          is_demo_mode BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    } else {
      // SQLite DDL
      this.sqliteDb.exec(`
        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          merchant_order_id TEXT UNIQUE NOT NULL,
          customer_email TEXT NOT NULL,
          amount REAL NOT NULL,
          currency TEXT NOT NULL DEFAULT 'USD',
          status TEXT NOT NULL DEFAULT 'PENDING',
          paypal_order_id TEXT,
          paypal_capture_id TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS paypal_events (
          id TEXT PRIMARY KEY,
          event_id TEXT UNIQUE NOT NULL,
          event_type TEXT NOT NULL,
          resource_type TEXT NOT NULL,
          resource_id TEXT NOT NULL,
          summary TEXT NOT NULL,
          raw_payload TEXT NOT NULL,
          raw_headers TEXT NOT NULL,
          signature_status TEXT NOT NULL,
          processing_status TEXT NOT NULL,
          failure_reason TEXT,
          idempotency_key TEXT NOT NULL,
          is_demo INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          processed_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_paypal_events_event_id ON paypal_events(event_id);
        CREATE INDEX IF NOT EXISTS idx_paypal_events_resource_id ON paypal_events(resource_id);

        CREATE TABLE IF NOT EXISTS reconciliations (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          paypal_order_id TEXT,
          paypal_capture_id TEXT,
          internal_status TEXT NOT NULL,
          paypal_status TEXT,
          internal_amount REAL NOT NULL,
          paypal_amount REAL,
          currency TEXT NOT NULL DEFAULT 'USD',
          discrepancy_type TEXT NOT NULL DEFAULT 'NONE',
          severity TEXT NOT NULL DEFAULT 'RESOLVED',
          evidence_summary TEXT NOT NULL,
          resolved_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_reconciliations_order ON reconciliations(order_id);
        CREATE INDEX IF NOT EXISTS idx_reconciliations_type ON reconciliations(discrepancy_type);

        CREATE TABLE IF NOT EXISTS audit_logs (
          id TEXT PRIMARY KEY,
          entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          action TEXT NOT NULL,
          actor TEXT NOT NULL,
          details TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_id);

        CREATE TABLE IF NOT EXISTS ai_diagnoses (
          id TEXT PRIMARY KEY,
          reconciliation_id TEXT NOT NULL REFERENCES reconciliations(id) ON DELETE CASCADE,
          order_id TEXT NOT NULL,
          diagnosis_title TEXT NOT NULL,
          root_cause_analysis TEXT NOT NULL,
          verified_evidence TEXT NOT NULL,
          recommended_safe_action TEXT NOT NULL,
          safe_action_payload TEXT NOT NULL,
          confidence_score REAL NOT NULL,
          provider_model TEXT NOT NULL,
          is_demo_mode INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );
      `);
    }
  }

  // Parameter and SQL mapper: translates $1, $2 into ? for SQLite and maps parameters in exact occurrence order
  private normalizeSqlAndParams(sql: string, params: any[], isPg: boolean): { sql: string; params: any[] } {
    if (isPg) return { sql, params };
    const orderedParams: any[] = [];
    const normalizedSql = sql.replace(/\$(\d+)/g, (_, match) => {
      const idx = parseInt(match, 10) - 1;
      orderedParams.push(params[idx]);
      return '?';
    });
    const serializedParams = this.normalizeParams(orderedParams, false);
    return { sql: normalizedSql, params: serializedParams };
  }

  // Serializes JSON parameters for SQLite if needed
  private normalizeParams(params: any[], isPg: boolean): any[] {
    if (isPg) return params;
    return params.map(p => {
      if (p === undefined) return null;
      if (typeof p === 'boolean') return p ? 1 : 0;
      if (typeof p === 'object' && p !== null && !(p instanceof Date)) {
        return JSON.stringify(p);
      }
      if (p instanceof Date) {
        return p.toISOString();
      }
      return p;
    });
  }

  // Deserializes JSON fields from SQLite rows
  private normalizeRow(row: any): any {
    if (!row) return row;
    const cloned = { ...row };
    for (const key of Object.keys(cloned)) {
      const val = cloned[key];
      if (typeof val === 'string' && (val.startsWith('{') || val.startsWith('['))) {
        try {
          cloned[key] = JSON.parse(val);
        } catch {
          // keep as string
        }
      }
      if (key === 'is_demo' && typeof val === 'number') {
        cloned[key] = Boolean(val);
      }
    }
    return cloned;
  }

  async query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    await this.init();
    const isPg = config.isPostgres;

    if (isPg) {
      const res = await this.pgPool.query(sql, params);
      return res.rows;
    } else {
      const { sql: normalizedSql, params: normalizedParams } = this.normalizeSqlAndParams(sql, params, false);
      const stmt = this.sqliteDb.prepare(normalizedSql);
      const rows = stmt.all(...normalizedParams);
      return rows.map((r: any) => this.normalizeRow(r)) as T[];
    }
  }

  async getOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  async exec(sql: string): Promise<void> {
    if (config.isPostgres) {
      if (!this.pgPool) {
        const { Pool } = await import('pg');
        this.pgPool = new Pool({ connectionString: config.databaseUrl });
      }
      await this.pgPool.query(sql);
    } else {
      if (!this.sqliteDb) {
        const { DatabaseSync } = await import('node:sqlite');
        const dbPath = path.resolve(process.cwd(), 'flowguard.db');
        this.sqliteDb = new DatabaseSync(dbPath);
      }
      this.sqliteDb.exec(sql);
    }
  }
}

export const db = new DatabaseManager();
