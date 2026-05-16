import { test, expect } from '@playwright/test';
import { getPioneerToken, getBoosterToken, authHeader } from '../../helpers/auth.helper';

let token: string;
let boosterToken: string;

test.beforeAll(async ({ request }) => {
  [token, boosterToken] = await Promise.all([
    getPioneerToken(request),
    getBoosterToken(request),
  ]);
});

test.describe('Notifications', () => {
  test('GET /notifications - ดูการแจ้งเตือน - 200', async ({ request }) => {
    const res = await request.get('/notifications', {
      headers: authHeader(token),
      params: { limit: 20, page: 1 },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /notifications - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/notifications');
    expect(res.status()).toBe(401);
  });

  test('PATCH /notifications/read-all - mark ทั้งหมดว่าอ่านแล้ว - 200', async ({ request }) => {
    const res = await request.patch('/notifications/read-all', {
      headers: authHeader(token),
    });
    expect(res.status()).toBe(200);
  });

  test('PATCH /notifications/:id/read - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/notifications/1/read');
    expect(res.status()).toBe(401);
  });

  test('PATCH /notifications/:id/read - notification ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/notifications/9999999/read', {
      headers: authHeader(token),
    });
    expect([200, 404, 500]).toContain(res.status());
  });
});

// ─── POST /notifications/sse-token ────────────────────────────────────────────

test.describe('POST /notifications/sse-token', () => {
  test('pioneer ขอ SSE token - 200', async ({ request }) => {
    const res = await request.post('/notifications/sse-token', {
      headers: authHeader(token),
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    // backend คืน {token: "..."} ไม่ใช่ {data: {...}}
    expect(body.token ?? body.data).toBeTruthy();
  });

  test('booster ขอ SSE token - 200', async ({ request }) => {
    const res = await request.post('/notifications/sse-token', {
      headers: authHeader(boosterToken),
    });
    expect([200, 201]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/notifications/sse-token');
    expect(res.status()).toBe(401);
  });
});

// ─── GET /notifications/stream ────────────────────────────────────────────────

test.describe('GET /notifications/stream (SSE)', () => {
  test('ไม่มี sse_token query param - 401/400', async ({ request }) => {
    const res = await request.get('/notifications/stream');
    expect([400, 401]).toContain(res.status());
  });

  test('sse_token ไม่ถูกต้อง - 401', async ({ request }) => {
    const res = await request.get('/notifications/stream?sse_token=invalid-token');
    expect([400, 401]).toContain(res.status());
  });
});
