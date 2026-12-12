import dotenv from 'dotenv';
import path from 'path';

// Load .env from server directory or root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database configuration (PostgreSQL URL or SQLite fallback)
  databaseUrl: process.env.DATABASE_URL || '',
  isPostgres: (process.env.DATABASE_URL || '').startsWith('postgres://') || (process.env.DATABASE_URL || '').startsWith('postgresql://'),

  // PayPal REST v2 Sandbox/Live credentials
  paypal: {
    clientId: process.env.PAYPAL_CLIENT_ID || '',
    clientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
    webhookId: process.env.PAYPAL_WEBHOOK_ID || '',
    mode: (process.env.PAYPAL_MODE || 'sandbox').toLowerCase() as 'sandbox' | 'live',
    get apiBase(): string {
      return this.mode === 'live' 
        ? 'https://api-m.paypal.com' 
        : 'https://api-m.sandbox.paypal.com';
    },
    get isConfigured(): boolean {
      return Boolean(this.clientId && this.clientSecret);
    }
  },

  // AI Provider configuration
  ai: {
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    modelName: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    get isConfigured(): boolean {
      return Boolean(this.geminiApiKey);
    }
  }
};
