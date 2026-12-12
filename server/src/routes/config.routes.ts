import { Router, Request, Response } from 'express';
import { config } from '../config/index.js';

export const configRouter = Router();

configRouter.get('/status', (_req: Request, res: Response) => {
  res.json({
    status: 'ONLINE',
    version: '1.0.0',
    paypal: {
      isConfigured: config.paypal.isConfigured,
      mode: config.paypal.mode,
      hasWebhookId: Boolean(config.paypal.webhookId),
      hasClientId: Boolean(config.paypal.clientId),
      endpoint: config.paypal.apiBase,
    },
    ai: {
      isConfigured: config.ai.isConfigured,
      model: config.ai.modelName,
      fallbackActive: !config.ai.isConfigured,
    },
    storage: {
      type: config.isPostgres ? 'PostgreSQL (Dedicated)' : 'node:sqlite (ACID Persistent)',
      isPersistent: true,
    },
    timestamp: new Date().toISOString(),
  });
});
