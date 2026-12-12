import { Router, Request, Response } from 'express';
import { db } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { Order } from '../types/index.js';
import { PaypalService } from '../services/paypal.service.js';
import { ReconciliationService } from '../services/reconciliation.service.js';
import { AuditService } from '../services/audit.service.js';

export const orderRouter = Router();

// Create an order
orderRouter.post('/', async (req: Request, res: Response) => {
  try {
    const { amount, currency = 'USD', customerEmail, description } = req.body;
    if (!amount || isNaN(parseFloat(amount))) {
      return res.status(400).json({ error: 'Valid amount is required' });
    }

    const orderId = uuidv4();
    const merchantOrderId = `FG-ORD-${Math.floor(100000 + Math.random() * 900000)}`;
    const parsedAmount = parseFloat(parseFloat(amount).toFixed(2));
    const now = new Date().toISOString();

    // Create PayPal order via REST v2
    const paypalOrder = await PaypalService.createOrder({
      merchantOrderId,
      amount: parsedAmount,
      currency,
      customerEmail: customerEmail || 'customer@example.com',
      description,
    });

    const newOrder: Order = {
      id: orderId,
      merchant_order_id: merchantOrderId,
      customer_email: customerEmail || 'customer@example.com',
      amount: parsedAmount,
      currency,
      status: 'PENDING',
      paypal_order_id: paypalOrder.id,
      paypal_capture_id: null,
      created_at: now,
      updated_at: now,
    };

    await db.query(
      `INSERT INTO orders (id, merchant_order_id, customer_email, amount, currency, status, paypal_order_id, paypal_capture_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        newOrder.id,
        newOrder.merchant_order_id,
        newOrder.customer_email,
        newOrder.amount,
        newOrder.currency,
        newOrder.status,
        newOrder.paypal_order_id,
        newOrder.paypal_capture_id,
        newOrder.created_at,
        newOrder.updated_at,
      ]
    );

    await AuditService.log('ORDER', orderId, 'ORDER_CREATED', 'MERCHANT_ADMIN', {
      merchantOrderId,
      amount: parsedAmount,
      paypalOrderId: paypalOrder.id,
    });

    res.status(201).json({
      order: newOrder,
      paypal: paypalOrder,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to create order' });
  }
});

// Capture PayPal Order
orderRouter.post('/:id/capture', async (req: Request, res: Response) => {
  try {
    const order = await db.getOne<Order>(`SELECT * FROM orders WHERE id = $1 OR paypal_order_id = $1`, [req.params.id]);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (!order.paypal_order_id) {
      return res.status(400).json({ error: 'Order has no associated PayPal order ID' });
    }

    // Capture payment via PayPal REST v2
    const captureResult = await PaypalService.captureOrder(order.paypal_order_id);

    const now = new Date().toISOString();
    const newStatus = captureResult.status === 'COMPLETED' ? 'CAPTURED' : 'FAILED';

    await db.query(
      `UPDATE orders SET status = $1, paypal_capture_id = $2, updated_at = $3 WHERE id = $4`,
      [newStatus, captureResult.captureId, now, order.id]
    );

    await AuditService.log('ORDER', order.id, 'ORDER_CAPTURED', 'MERCHANT_ADMIN', {
      captureId: captureResult.captureId,
      status: newStatus,
      amount: captureResult.amount,
    });

    // Run reconciliation right after capture
    const recon = await ReconciliationService.reconcileOrder(order.id);

    const updatedOrder = await db.getOne<Order>(`SELECT * FROM orders WHERE id = $1`, [order.id]);

    res.json({
      order: updatedOrder,
      capture: captureResult,
      reconciliation: recon,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Capture failed' });
  }
});

// List orders
orderRouter.get('/', async (req: Request, res: Response) => {
  try {
    const status = req.query.status as string;
    let sql = `SELECT * FROM orders`;
    const params: any[] = [];

    if (status) {
      params.push(status);
      sql += ` WHERE status = $1`;
    }

    sql += ` ORDER BY created_at DESC LIMIT 50`;
    const orders = await db.query<Order>(sql, params);
    res.json({ orders });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get order details with events & reconciliation
orderRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const order = await db.getOne<Order>(`SELECT * FROM orders WHERE id = $1 OR paypal_order_id = $1`, [req.params.id]);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const events = await db.query(
      `SELECT * FROM paypal_events WHERE resource_id = $1 OR raw_payload LIKE $2 ORDER BY created_at DESC`,
      [order.paypal_order_id || order.id, `%${order.paypal_order_id || order.id}%`]
    );

    const reconciliation = await db.getOne(
      `SELECT * FROM reconciliations WHERE order_id = $1`,
      [order.id]
    );

    const auditLogs = await AuditService.getLogsForEntity(order.id);

    res.json({
      order,
      events,
      reconciliation,
      auditLogs,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
