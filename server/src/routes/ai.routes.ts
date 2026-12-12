import { Router, Request, Response } from 'express';
import { AICopilotService } from '../services/ai.service.js';
import { db } from '../db/index.js';

export const aiRouter = Router();

// Diagnose a reconciliation discrepancy
aiRouter.post('/diagnose/:reconciliationId', async (req: Request, res: Response) => {
  try {
    const diagnosis = await AICopilotService.diagnoseDiscrepancy(req.params.reconciliationId);
    res.json({ diagnosis });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get existing diagnosis for reconciliation
aiRouter.get('/diagnosis/:reconciliationId', async (req: Request, res: Response) => {
  try {
    const diagnosis = await AICopilotService.getDiagnosisForReconciliation(req.params.reconciliationId);
    if (!diagnosis) {
      return res.status(404).json({ error: 'No diagnosis found for this reconciliation' });
    }
    res.json({ diagnosis });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// List all past diagnoses
aiRouter.get('/diagnoses', async (_req: Request, res: Response) => {
  try {
    const diagnoses = await db.query(`SELECT * FROM ai_diagnoses ORDER BY created_at DESC LIMIT 50`);
    res.json({ diagnoses });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Conversational FlowGuard Intelligence Q&A
aiRouter.post('/query', async (req: Request, res: Response) => {
  try {
    const { query, orderId } = req.body;
    if (!query) {
      return res.status(400).json({ error: 'Query parameter is required' });
    }
    const result = await AICopilotService.answerQuery(query, orderId);
    res.json({ result });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
