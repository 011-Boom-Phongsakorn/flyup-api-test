import { test, expect } from '@playwright/test';
import { getPioneerToken, getBoosterToken, authHeader } from '../../helpers/auth.helper';

let pioneerToken: string;
let boosterToken: string;

test.beforeAll(async ({ request }) => {
  [pioneerToken, boosterToken] = await Promise.all([
    getPioneerToken(request),
    getBoosterToken(request),
  ]);
});

// ─── POST /chat/messages ───────────────────────────────────────────────────────

test.describe('POST /chat/messages', () => {
  test('pioneer ส่งข้อความ AI - 200', async ({ request }) => {
    const res = await request.post('/chat/messages', {
      headers: authHeader(pioneerToken),
      data: { message: 'ช่วยสรุปโปรเจกต์ของฉันให้หน่อย' },
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('booster ส่งข้อความ AI - 200', async ({ request }) => {
    const res = await request.post('/chat/messages', {
      headers: authHeader(boosterToken),
      data: { message: 'มีโปรเจกต์อะไรน่าสนใจบ้าง?' },
    });
    expect([200, 201]).toContain(res.status());
  });

  test('ข้อมูลไม่ครบ (ไม่มี message) - 400', async ({ request }) => {
    const res = await request.post('/chat/messages', {
      headers: authHeader(pioneerToken),
      data: {},
    });
    expect([400, 422, 500]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/chat/messages', {
      data: { message: 'hello' },
    });
    expect(res.status()).toBe(401);
  });
});

// ─── POST /chat/actions/confirm ───────────────────────────────────────────────

test.describe('POST /chat/actions/confirm', () => {
  test('ยืนยัน action - ข้อมูลไม่ถูกต้อง - 400/422', async ({ request }) => {
    const res = await request.post('/chat/actions/confirm', {
      headers: authHeader(pioneerToken),
      data: {},
    });
    expect([400, 422, 500]).toContain(res.status());
  });

  test('action_id ไม่มีอยู่ - 400/404', async ({ request }) => {
    const res = await request.post('/chat/actions/confirm', {
      headers: authHeader(pioneerToken),
      data: { action_id: 'nonexistent-action-id-9999', confirmed: true },
    });
    expect([400, 404, 422]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/chat/actions/confirm', {
      data: { action_id: 'some-id', confirmed: true },
    });
    expect(res.status()).toBe(401);
  });
});
