import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import { db } from './db/index.js';
import { orderRouter } from './routes/order.routes.js';
import { webhookRouter } from './routes/webhook.routes.js';
import { reconciliationRouter } from './routes/reconciliation.routes.js';
import { aiRouter } from './routes/ai.routes.js';
import { simulationRouter } from './routes/simulation.routes.js';
import { analyticsRouter } from './routes/analytics.routes.js';
import { configRouter } from './routes/config.routes.js';
import { disputeRouter } from './routes/dispute.routes.js';
import { reportsRouter } from './routes/reports.routes.js';
import { SimulationService } from './services/simulation.service.js';

const app = express();

// Middlewares
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'PayPal-Request-Id'],
}));

// Express JSON parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/orders', orderRouter);
app.use('/api/webhooks', webhookRouter);
app.use('/api/reconciliations', reconciliationRouter);
app.use('/api/ai', aiRouter);
app.use('/api/simulate', simulationRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/config', configRouter);
app.use('/api/disputes', disputeRouter);
app.use('/api/reports', reportsRouter);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'FlowGuard AI Engine', timestamp: new Date().toISOString() });
});

// Automatic seed if database is pristine
async function seedInitialDataIfEmpty() {
  try {
    const countRes = await db.getOne<{ count: number }>(`SELECT COUNT(*) as count FROM orders`);
    if (countRes && Number(countRes.count) === 0) {
      console.log('🌱 Seeding initial labeled demonstration scenarios for immediate live evaluation...');
      await SimulationService.runHappyPath();
      await SimulationService.runMissingWebhook();
      console.log('✅ Initial demo datasets ready.');
    }
  } catch (err: any) {
    console.warn('Initial seed skipped or deferred:', err.message);
  }
}

// Start Server
async function startServer() {
  try {
    console.log('🚀 Initializing FlowGuard AI Backend Engine...');
    await db.init();
    await seedInitialDataIfEmpty();

    app.listen(config.port, () => {
      console.log(`=======================================================`);
      console.log(`🛡️  FlowGuard AI Engine active on http://localhost:${config.port}`);
      console.log(`💳 PayPal Mode: ${config.paypal.mode.toUpperCase()} (Configured: ${config.paypal.isConfigured})`);
      console.log(`🧠 AI Provider: ${config.ai.isConfigured ? 'Google Gemini (' + config.ai.modelName + ')' : 'Deterministic Forensics Fallback'}`);
      console.log(`💾 Storage Engine: ${config.isPostgres ? 'PostgreSQL' : 'Persistent node:sqlite'}`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('Fatal initialization error:', err);
    process.exit(1);
  }
}

startServer();
