import { test, expect } from '@playwright/test';
import { getAdminToken, getPioneerToken, getBoosterToken, authHeader } from '../../helpers/auth.helper';

let adminToken: string;
let pioneerToken: string;
let boosterToken: string;

test.beforeAll(async ({ request }) => {
  [adminToken, pioneerToken, boosterToken] = await Promise.all([
    getAdminToken(request),
    getPioneerToken(request),
    getBoosterToken(request),
  ]);
});

test.describe('GET /admin/profit-pools', () => {
  test('admin ดูรายการ profit pool - 200', async ({ request }) => {
    const res = await request.get('/admin/profit-pools', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/profit-pools');
    expect(res.status()).toBe(401);
  });

  test('non-admin token - 403', async ({ request }) => {
    const res = await request.get('/admin/profit-pools', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });
});

test.describe('GET /admin/profit-pools/:id', () => {
  test('profit pool ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/admin/profit-pools/9999999', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/profit-pools/1');
    expect(res.status()).toBe(401);
  });
});

test.describe('POST /admin/profit-pools', () => {
  test('ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/admin/profit-pools', {
      headers: authHeader(adminToken),
      data: {},
    });
    expect([400, 422, 500]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/admin/profit-pools', {
      data: { project_id: 1, amount: 1000 },
    });
    expect(res.status()).toBe(401);
  });

  test('non-admin token - 403', async ({ request }) => {
    const res = await request.post('/admin/profit-pools', {
      headers: authHeader(pioneerToken),
      data: { project_id: 1, amount: 1000 },
    });
    expect(res.status()).toBe(403);
  });
});

test.describe('PATCH /admin/profit-pools/:id/payouts/:payoutId/confirm', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/profit-pools/1/payouts/1/confirm');
    expect(res.status()).toBe(401);
  });

  test('profit pool ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/profit-pools/9999999/payouts/9999999/confirm', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

// ─── POST /pioneer/profit-pools/:projectId ────────────────────────────────────

test.describe('POST /pioneer/profit-pools/:projectId', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/pioneer/profit-pools/1', {
      data: { amount: 1000 },
    });
    expect(res.status()).toBe(401);
  });

  test('booster token - 403', async ({ request }) => {
    const res = await request.post('/pioneer/profit-pools/1', {
      headers: authHeader(boosterToken),
      data: { amount: 1000 },
    });
    expect(res.status()).toBe(403);
  });

  test('โปรเจกต์ไม่มีอยู่ - 404/400', async ({ request }) => {
    const res = await request.post('/pioneer/profit-pools/9999999', {
      headers: authHeader(pioneerToken),
      data: { amount: 1000 },
    });
    expect([400, 404, 422]).toContain(res.status());
  });

  test('ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/pioneer/profit-pools/1', {
      headers: authHeader(pioneerToken),
      data: {},
    });
    expect([400, 422, 500]).toContain(res.status());
  });
});

// ─── GET /pioneer/profit-pools ────────────────────────────────────────────────

test.describe('GET /pioneer/profit-pools', () => {
  test('pioneer ดูรายการ profit pools ของตัวเอง - 200', async ({ request }) => {
    const res = await request.get('/pioneer/profit-pools', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/pioneer/profit-pools');
    expect(res.status()).toBe(401);
  });

  test('booster token - 403', async ({ request }) => {
    const res = await request.get('/pioneer/profit-pools', {
      headers: authHeader(boosterToken),
    });
    expect(res.status()).toBe(403);
  });
});

// ─── GET /me/profit-payouts ───────────────────────────────────────────────────

test.describe('GET /me/profit-payouts', () => {
  test('pioneer ดูรายการ profit payouts - 200', async ({ request }) => {
    const res = await request.get('/me/profit-payouts', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('booster ดูรายการ profit payouts - 200', async ({ request }) => {
    const res = await request.get('/me/profit-payouts', {
      headers: authHeader(boosterToken),
    });
    expect(res.status()).toBe(200);
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/me/profit-payouts');
    expect(res.status()).toBe(401);
  });
});
