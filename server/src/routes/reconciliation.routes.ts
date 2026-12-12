import { Router, Request, Response } from 'express';
import { ReconciliationService } from '../services/reconciliation.service.js';
import { db } from '../db/index.js';

export const reconciliationRouter = Router();

// List reconciliation records
reconciliationRouter.get('/', async (req: Request, res: Response) => {
  try {
    const severity = req.query.severity as string | undefined;
    const discrepancyType = req.query.type as string | undefined;
    const records = await ReconciliationService.getReconciliations({ severity, discrepancyType });
    res.json({ reconciliations: records });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Trigger full reconciliation sweep across all orders
reconciliationRouter.post('/sweep', async (_req: Request, res: Response) => {
  try {
    const summary = await ReconciliationService.reconcileAll();
    res.json({
      message: 'Reconciliation sweep completed',
      ...summary,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get single reconciliation record
reconciliationRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const record = await db.getOne(`SELECT * FROM reconciliations WHERE id = $1`, [req.params.id]);
    if (!record) return res.status(404).json({ error: 'Reconciliation record not found' });
    res.json({ reconciliation: record });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Execute safe resolution action
reconciliationRouter.post('/:id/resolve', async (req: Request, res: Response) => {
  try {
    const action = req.body.action as 'SYNC_WITH_PAYPAL' | 'MARK_RESOLVED_MANUAL' | 'VOID_ORDER';
    if (!['SYNC_WITH_PAYPAL', 'MARK_RESOLVED_MANUAL', 'VOID_ORDER'].includes(action)) {
      return res.status(400).json({ error: 'Invalid resolution action' });
    }

    const updated = await ReconciliationService.executeSafeResolution(req.params.id, action);
    res.json({
      message: `Resolution action ${action} executed safely`,
      reconciliation: updated,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
