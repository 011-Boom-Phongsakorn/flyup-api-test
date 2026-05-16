import { test, expect } from '@playwright/test';
import crypto from 'crypto';

// สร้าง Stripe-Signature header เหมือนที่ Stripe ส่งมาจริงๆ
// format: t=<unix_timestamp>,v1=<hmac_sha256(timestamp.payload, secret)>
// Stripe Go SDK strip "whsec_" prefix แล้ว base64-decode ก่อนใช้เป็น HMAC key
function buildStripeSignature(payload: string, secret: string): string {
  const timestamp = Math.floor(Date.now() / 1000);
  const signed = `${timestamp}.${payload}`;
  // Stripe Go SDK ใช้ raw secret string เป็น HMAC key (ไม่ decode)
  const key = Buffer.from(secret);
  const sig = crypto.createHmac('sha256', key).update(signed, 'utf8').digest('hex');
  return `t=${timestamp},v1=${sig}`;
}

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? '';

const PAYMENT_SUCCEEDED_PAYLOAD = JSON.stringify({
  id: 'evt_test_succeeded',
  object: 'event',
  api_version: '2024-06-20',
  created: Math.floor(Date.now() / 1000),
  livemode: false,
  type: 'payment_intent.succeeded',
  data: {
    object: {
      id: 'pi_test_placeholder',
      object: 'payment_intent',
      amount: 100000,
      currency: 'thb',
      status: 'succeeded',
      metadata: {},
    },
  },
});

const PAYMENT_FAILED_PAYLOAD = JSON.stringify({
  id: 'evt_test_failed',
  object: 'event',
  api_version: '2024-06-20',
  created: Math.floor(Date.now() / 1000),
  livemode: false,
  type: 'payment_intent.payment_failed',
  data: {
    object: {
      id: 'pi_test_placeholder',
      object: 'payment_intent',
      amount: 100000,
      currency: 'thb',
      status: 'requires_payment_method',
      metadata: {},
    },
  },
});

// ─── Invalid signature cases (ทำได้เสมอ ไม่ต้องการ secret) ────────────────────

test.describe('POST /stripe/webhook - invalid signature', () => {
  test('ไม่มี Stripe-Signature header - 400', async ({ request }) => {
    const res = await request.post('/stripe/webhook', {
      headers: { 'Content-Type': 'application/json' },
      data: PAYMENT_SUCCEEDED_PAYLOAD,
    });
    expect(res.status()).toBe(400);
  });

  test('Stripe-Signature เป็น string ว่าง - 400', async ({ request }) => {
    const res = await request.post('/stripe/webhook', {
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': '',
      },
      data: PAYMENT_SUCCEEDED_PAYLOAD,
    });
    expect(res.status()).toBe(400);
  });

  test('Stripe-Signature ผิด format - 400', async ({ request }) => {
    const res = await request.post('/stripe/webhook', {
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': 'invalid-signature-string',
      },
      data: PAYMENT_SUCCEEDED_PAYLOAD,
    });
    expect(res.status()).toBe(400);
  });

  test('Stripe-Signature มี format ถูกแต่ sign ด้วย secret ผิด - 400', async ({ request }) => {
    const fakeSig = buildStripeSignature(PAYMENT_SUCCEEDED_PAYLOAD, 'wrong_secret_key');
    const res = await request.post('/stripe/webhook', {
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': fakeSig,
      },
      data: PAYMENT_SUCCEEDED_PAYLOAD,
    });
    expect(res.status()).toBe(400);
  });

  test('payload ถูกแก้ไขหลัง sign - signature mismatch - 400', async ({ request }) => {
    const secret = WEBHOOK_SECRET || 'any_secret';
    const originalPayload = JSON.stringify({ type: 'payment_intent.succeeded', data: {} });
    const sig = buildStripeSignature(originalPayload, secret);

    // ส่ง payload ที่แตกต่างจากที่ใช้ sign
    const tamperedPayload = JSON.stringify({ type: 'payment_intent.succeeded', data: { hacked: true } });
    const res = await request.post('/stripe/webhook', {
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': sig,
      },
      data: tamperedPayload,
    });
    expect(res.status()).toBe(400);
  });
});

// ─── Valid signature cases (ต้องการ STRIPE_WEBHOOK_SECRET ใน .env) ─────────────

test.describe('POST /stripe/webhook - valid signature', () => {
  test.skip(!WEBHOOK_SECRET, 'ข้าม: STRIPE_WEBHOOK_SECRET ไม่ได้ set ใน .env');

  test('payment_intent.succeeded - 200', async ({ request }) => {
    const sig = buildStripeSignature(PAYMENT_SUCCEEDED_PAYLOAD, WEBHOOK_SECRET);
    const res = await request.post('/stripe/webhook', {
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': sig,
      },
      data: PAYMENT_SUCCEEDED_PAYLOAD,
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('received', true);
  });

  test('payment_intent.payment_failed - 200', async ({ request }) => {
    const sig = buildStripeSignature(PAYMENT_FAILED_PAYLOAD, WEBHOOK_SECRET);
    const res = await request.post('/stripe/webhook', {
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': sig,
      },
      data: PAYMENT_FAILED_PAYLOAD,
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('received', true);
  });

  test('event type ที่ไม่รู้จัก (unknown event) - 200/400', async ({ request }) => {
    const unknownPayload = JSON.stringify({
      id: 'evt_test_unknown',
      object: 'event',
      api_version: '2024-06-20',
      created: Math.floor(Date.now() / 1000),
      livemode: false,
      type: 'customer.created',
      data: { object: { id: 'cus_test', object: 'customer' } },
    });
    const sig = buildStripeSignature(unknownPayload, WEBHOOK_SECRET);
    const res = await request.post('/stripe/webhook', {
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': sig,
      },
      data: unknownPayload,
    });
    // server อาจ ignore gracefully (200) หรือ fail unmarshal unknown event type (400)
    expect([200, 400]).toContain(res.status());
  });
});
