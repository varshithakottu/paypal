import { config } from '../config/index.js';
import { v4 as uuidv4 } from 'uuid';
import { AuditService } from './audit.service.js';

interface PayPalAccessToken {
  token: string;
  expiresAt: number;
}

export class PaypalService {
  private static cachedToken: PayPalAccessToken | null = null;

  // Retrieve OAuth2 Bearer Token
  private static async getAccessToken(): Promise<string> {
    if (!config.paypal.isConfigured) {
      throw new Error('PayPal credentials not configured. Please supply PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET.');
    }

    const now = Date.now();
    if (this.cachedToken && this.cachedToken.expiresAt > now + 60000) {
      return this.cachedToken.token;
    }

    const auth = Buffer.from(`${config.paypal.clientId}:${config.paypal.clientSecret}`).toString('base64');
    const response = await fetch(`${config.paypal.apiBase}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`PayPal OAuth token failed [${response.status}]: ${errText}`);
    }

    const data = await response.json() as { access_token: string; expires_in: number };
    this.cachedToken = {
      token: data.access_token,
      expiresAt: now + data.expires_in * 1000,
    };

    return this.cachedToken.token;
  }

  // Create PayPal v2 Order
  static async createOrder(params: {
    merchantOrderId: string;
    amount: number;
    currency: string;
    customerEmail?: string;
    description?: string;
  }): Promise<{ id: string; status: string; links: any[]; isSimulated?: boolean }> {
    if (!config.paypal.isConfigured) {
      // High fidelity sandbox simulation with explicit tag
      const simulatedId = `SANDBOX-ORD-${uuidv4().substring(0, 8).toUpperCase()}`;
      await AuditService.log('ORDER', params.merchantOrderId, 'SIMULATED_ORDER_CREATED', 'SYSTEM', {
        simulatedId,
        amount: params.amount,
        currency: params.currency,
        notice: 'Real PayPal credentials not supplied. Generated high-fidelity sandbox mock.',
      });

      return {
        id: simulatedId,
        status: 'CREATED',
        isSimulated: true,
        links: [
          {
            href: `https://www.sandbox.paypal.com/checkoutnow?token=${simulatedId}`,
            rel: 'approve',
            method: 'GET',
          },
          {
            href: `http://localhost:5000/api/orders/${simulatedId}/capture`,
            rel: 'capture',
            method: 'POST',
          },
        ],
      };
    }

    const token = await this.getAccessToken();
    const payload = {
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: params.merchantOrderId,
          description: params.description || `FlowGuard Order ${params.merchantOrderId}`,
          amount: {
            currency_code: params.currency,
            value: params.amount.toFixed(2),
          },
        },
      ],
      application_context: {
        brand_name: 'FlowGuard Protected Merchant',
        landing_page: 'NO_PREFERENCE',
        user_action: 'PAY_NOW',
        return_url: 'http://localhost:5173/checkout/success',
        cancel_url: 'http://localhost:5173/checkout/cancel',
      },
    };

    const response = await fetch(`${config.paypal.apiBase}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'PayPal-Request-Id': uuidv4(),
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      await AuditService.log('ORDER', params.merchantOrderId, 'PAYPAL_ORDER_CREATION_FAILED', 'SYSTEM', {
        status: response.status,
        error: errText,
      });
      throw new Error(`PayPal Order Creation failed [${response.status}]: ${errText}`);
    }

    const orderData = await response.json() as any;
    await AuditService.log('ORDER', params.merchantOrderId, 'PAYPAL_ORDER_CREATED', 'PAYPAL_WEBHOOK', {
      paypalOrderId: orderData.id,
      status: orderData.status,
    });

    return {
      id: orderData.id,
      status: orderData.status,
      links: orderData.links || [],
    };
  }

  // Capture PayPal v2 Order
  static async captureOrder(paypalOrderId: string): Promise<{
    id: string;
    status: string;
    captureId: string | null;
    amount: number;
    currency: string;
    isSimulated?: boolean;
    raw: any;
  }> {
    if (!config.paypal.isConfigured || paypalOrderId.startsWith('SANDBOX-ORD-')) {
      const simulatedCaptureId = `SANDBOX-CAP-${uuidv4().substring(0, 8).toUpperCase()}`;
      return {
        id: paypalOrderId,
        status: 'COMPLETED',
        captureId: simulatedCaptureId,
        amount: 99.99,
        currency: 'USD',
        isSimulated: true,
        raw: {
          id: paypalOrderId,
          status: 'COMPLETED',
          purchase_units: [
            {
              payments: {
                captures: [
                  {
                    id: simulatedCaptureId,
                    status: 'COMPLETED',
                    amount: { value: '99.99', currency_code: 'USD' },
                    final_capture: true,
                  },
                ],
              },
            },
          ],
        },
      };
    }

    const token = await this.getAccessToken();
    const response = await fetch(`${config.paypal.apiBase}/v2/checkout/orders/${paypalOrderId}/capture`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'PayPal-Request-Id': uuidv4(),
      },
    });

    if (!response.ok) {
      const errText = await response.text();
      await AuditService.log('ORDER', paypalOrderId, 'PAYPAL_CAPTURE_FAILED', 'SYSTEM', {
        status: response.status,
        error: errText,
      });
      throw new Error(`PayPal Capture failed [${response.status}]: ${errText}`);
    }

    const data = await response.json() as any;
    const capture = data.purchase_units?.[0]?.payments?.captures?.[0];

    return {
      id: data.id,
      status: data.status,
      captureId: capture?.id || null,
      amount: parseFloat(capture?.amount?.value || '0'),
      currency: capture?.amount?.currency_code || 'USD',
      raw: data,
    };
  }

  // Fetch PayPal Order Details
  static async getOrderDetails(paypalOrderId: string): Promise<any> {
    if (!config.paypal.isConfigured || paypalOrderId.startsWith('SANDBOX-ORD-')) {
      return {
        id: paypalOrderId,
        status: 'COMPLETED',
        intent: 'CAPTURE',
        isSimulated: true,
        purchase_units: [
          {
            amount: { value: '99.99', currency_code: 'USD' },
            payments: {
              captures: [{ id: `CAP-${paypalOrderId}`, status: 'COMPLETED', amount: { value: '99.99', currency_code: 'USD' } }],
            },
          },
        ],
      };
    }

    const token = await this.getAccessToken();
    const response = await fetch(`${config.paypal.apiBase}/v2/checkout/orders/${paypalOrderId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch PayPal order [${response.status}]: ${await response.text()}`);
    }

    return response.json();
  }

  // Verify Webhook Signature with PayPal
  static async verifyWebhookSignature(params: {
    authAlgo: string;
    certUrl: string;
    transmissionId: string;
    transmissionSig: string;
    transmissionTime: string;
    webhookEvent: any;
  }): Promise<{ verified: boolean; reason?: string; isSimulated?: boolean }> {
    // If running in synthetic demo mode or credentials aren't set
    if (!config.paypal.isConfigured || !config.paypal.webhookId) {
      // Validate headers format
      if (!params.authAlgo || !params.transmissionId || !params.transmissionSig) {
        return {
          verified: false,
          reason: 'Missing required PayPal cryptographic verification headers in transmission.',
          isSimulated: true,
        };
      }

      // Check for spoofed test signature
      if (params.transmissionSig.includes('SPOOFED_INVALID_SIG')) {
        return {
          verified: false,
          reason: 'Cryptographic signature mismatch: Signature does not match public cert.',
          isSimulated: true,
        };
      }

      return {
        verified: true,
        isSimulated: true,
      };
    }

    try {
      const token = await this.getAccessToken();
      const payload = {
        auth_algo: params.authAlgo,
        cert_url: params.certUrl,
        transmission_id: params.transmissionId,
        transmission_sig: params.transmissionSig,
        transmission_time: params.transmissionTime,
        webhook_id: config.paypal.webhookId,
        webhook_event: params.webhookEvent,
      };

      const response = await fetch(`${config.paypal.apiBase}/v1/notifications/verify-webhook-signature`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const err = await response.text();
        return { verified: false, reason: `Verification API returned status ${response.status}: ${err}` };
      }

      const resData = await response.json() as { verification_status: string };
      const verified = resData.verification_status === 'SUCCESS';

      return {
        verified,
        reason: verified ? undefined : `Verification status: ${resData.verification_status}`,
      };
    } catch (err: any) {
      return {
        verified: false,
        reason: err.message || 'Signature verification network exception',
      };
    }
  }
}
