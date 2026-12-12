import { Router, Request, Response } from 'express';
import { SimulationService } from '../services/simulation.service.js';

export const simulationRouter = Router();

// Trigger a specific demonstration scenario
simulationRouter.post('/:scenarioId', async (req: Request, res: Response) => {
  try {
    const { scenarioId } = req.params;

    if (scenarioId === 'reset') {
      // Clear demonstration data and re-seed baseline scenarios
      await (await import('../db/index.js')).db.exec(`
        DELETE FROM ai_diagnoses;
        DELETE FROM reconciliations;
        DELETE FROM paypal_events;
        DELETE FROM audit_logs;
        DELETE FROM orders;
      `);
      await SimulationService.runHappyPath();
      await SimulationService.runMissingWebhook();

      return res.json({
        success: true,
        message: 'Demonstration environment successfully reset to pristine baseline state.',
      });
    }

    let result;

    switch (scenarioId) {
      case 'happy-path':
        result = await SimulationService.runHappyPath();
        break;
      case 'duplicate-storm':
        result = await SimulationService.runDuplicateStorm();
        break;
      case 'missing-webhook':
        result = await SimulationService.runMissingWebhook();
        break;
      case 'amount-mismatch':
        result = await SimulationService.runAmountMismatch();
        break;
      case 'spoofed-webhook':
        result = await SimulationService.runSpoofedWebhook();
        break;
      default:
        return res.status(400).json({
          error: `Unknown scenario: ${scenarioId}. Valid scenarios: happy-path, duplicate-storm, missing-webhook, amount-mismatch, spoofed-webhook`,
        });
    }

    res.json({
      success: true,
      scenario: result,
      notice: 'DEMONSTRATION MODE: All generated telemetry and payloads are synthetically simulated and clearly labeled.',
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// List all scenarios metadata
simulationRouter.get('/', (_req: Request, res: Response) => {
  res.json({
    scenarios: [
      {
        id: 'happy-path',
        title: 'Clean Sandbox Payment',
        description: 'Orders created, captured via PayPal, signature verified, and 100% reconciled.',
        tag: 'Success Flow',
        severity: 'RESOLVED',
      },
      {
        id: 'duplicate-storm',
        title: 'Duplicate Webhook Storm',
        description: 'Simulates network retry replay (3x deliveries). Idempotency engine absorbs duplicates safely.',
        tag: 'Reliability / Idempotency',
        severity: 'RESOLVED',
      },
      {
        id: 'missing-webhook',
        title: 'Silent Webhook Drop',
        description: 'Customer is charged on PayPal, but webhook notification is dropped. AI Copilot detects and resolves.',
        tag: 'Desync Recovery',
        severity: 'HIGH',
      },
      {
        id: 'amount-mismatch',
        title: 'Cart Tampering / Amount Mismatch',
        description: 'Order value ($199) deviates from PayPal capture ($19). FlowGuard detects financial drift.',
        tag: 'Financial Fraud Protection',
        severity: 'CRITICAL',
      },
      {
        id: 'spoofed-webhook',
        title: 'Signature Spoofing Quarantine',
        description: 'Incoming fake webhook with spoofed signature is quarantined. Order ledger remains untouched.',
        tag: 'Security & Signatures',
        severity: 'CRITICAL',
      },
    ],
  });
});
