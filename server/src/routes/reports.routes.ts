import { Router, Request, Response } from 'express';
import { db } from '../db/index.js';
import { Order, PayPalWebhookEvent, ReconciliationRecord } from '../types/index.js';

export const reportsRouter = Router();

// Executive reliability & reconciliation summary report
reportsRouter.get('/summary', async (_req: Request, res: Response) => {
  try {
    const orders = await db.query<Order>(`SELECT * FROM orders ORDER BY created_at DESC`);
    const events = await db.query<PayPalWebhookEvent>(`SELECT * FROM paypal_events ORDER BY created_at DESC`);
    const reconciliations = await db.query<ReconciliationRecord>(`SELECT * FROM reconciliations ORDER BY updated_at DESC`);

    const totalSettled = orders
      .filter((o) => o.status === 'CAPTURED')
      .reduce((sum, o) => sum + Number(o.amount), 0);

    const duplicateCount = events.filter((e) => e.processing_status === 'DUPLICATE_IGNORED').length;
    const quarantinedCount = events.filter((e) => e.signature_status === 'FAILED').length;
    const activeDiscrepancies = reconciliations.filter((r) => r.severity !== 'RESOLVED').length;

    const summary = {
      generated_at: new Date().toISOString(),
      report_title: 'FlowGuard AI Merchant Payment Reliability Audit',
      time_period: 'All-Time (Sandbox & Simulated Operations)',
      metrics: {
        total_orders_registered: orders.length,
        total_settled_volume_usd: parseFloat(totalSettled.toFixed(2)),
        duplicate_events_intercepted: duplicateCount,
        quarantined_signature_failures: quarantinedCount,
        active_discrepancies: activeDiscrepancies,
        resolved_discrepancies: reconciliations.length - activeDiscrepancies,
      },
      discrepancy_breakdown: {
        amount_mismatch: reconciliations.filter((r) => r.discrepancy_type === 'AMOUNT_MISMATCH').length,
        status_desync: reconciliations.filter((r) => r.discrepancy_type === 'STATUS_DESYNC').length,
        missing_webhook: reconciliations.filter((r) => r.discrepancy_type === 'MISSING_WEBHOOK').length,
        signature_spoofed: reconciliations.filter((r) => r.discrepancy_type === 'SIGNATURE_SPOOFED').length,
      },
      audit_notice: 'All demonstration records are explicitly tagged as synthetic simulation.',
    };

    res.json({ report: summary });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Downloadable Export in CSV or JSON
reportsRouter.get('/export', async (req: Request, res: Response) => {
  try {
    const format = (req.query.format as string) || 'json';
    const orders = await db.query<Order>(`SELECT * FROM orders ORDER BY created_at DESC`);

    if (format === 'csv') {
      const headers = 'Internal_ID,Merchant_Order_ID,Customer_Email,Amount,Currency,Status,PayPal_Order_ID,Created_At\n';
      const rows = orders
        .map(
          (o) =>
            `"${o.id}","${o.merchant_order_id}","${o.customer_email}",${o.amount},"${o.currency}","${o.status}","${o.paypal_order_id || 'NONE'}","${o.created_at}"`
        )
        .join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="flowguard_orders_report.csv"');
      return res.send(headers + rows);
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="flowguard_audit_report.json"');
    res.json({ orders });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
