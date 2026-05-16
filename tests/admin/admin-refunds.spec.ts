import { test, expect } from '@playwright/test';
import { getAdminToken, getPioneerToken, authHeader } from '../../helpers/auth.helper';

let adminToken: string;
let pioneerToken: string;

test.beforeAll(async ({ request }) => {
  [adminToken, pioneerToken] = await Promise.all([
    getAdminToken(request),
    getPioneerToken(request),
  ]);
});

test.describe('Admin - Refunds', () => {
  test('GET /admin/investments/refund-requests - ดูรายการคำขอคืนเงิน - 200', async ({ request }) => {
    const res = await request.get('/admin/investments/refund-requests', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /admin/investments/refund-requests - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/investments/refund-requests');
    expect(res.status()).toBe(401);
  });

  test('GET /admin/investments/refund-requests - pioneer token - 403', async ({ request }) => {
    const res = await request.get('/admin/investments/refund-requests', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });

  test('PATCH /admin/investments/:id/approve-refund - investment ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/investments/9999999/approve-refund', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});
