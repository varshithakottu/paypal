import { Router, Request, Response } from 'express';
import { DisputeService } from '../services/dispute.service.js';

export const disputeRouter = Router();

// List all dispute evidence cases
disputeRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const disputes = await DisputeService.listDisputes();
    res.json({ disputes });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get single dispute case
disputeRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const dispute = await DisputeService.getDispute(req.params.id);
    if (!dispute) return res.status(404).json({ error: 'Dispute case not found' });
    res.json({ dispute });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update checklist item
disputeRouter.post('/:id/checklist', async (req: Request, res: Response) => {
  try {
    const { itemId, isProvided } = req.body;
    if (!itemId || typeof isProvided !== 'boolean') {
      return res.status(400).json({ error: 'itemId and isProvided boolean are required' });
    }

    const updated = await DisputeService.updateChecklist(req.params.id, itemId, isProvided);
    res.json({ dispute: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
