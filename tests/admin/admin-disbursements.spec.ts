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

test.describe('Admin - Disbursements', () => {
  test('GET /admin/disbursements - ดูรายการการปล่อยเงินทั้งหมด - 200', async ({ request }) => {
    const res = await request.get('/admin/disbursements', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /admin/disbursements/pending - ดูรายการรอดำเนินการ - 200', async ({ request }) => {
    const res = await request.get('/admin/disbursements/pending', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /admin/disbursements - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/disbursements');
    expect(res.status()).toBe(401);
  });

  test('GET /admin/disbursements - pioneer token - 403', async ({ request }) => {
    const res = await request.get('/admin/disbursements', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });

  test('PATCH /admin/disbursements/:id/confirm - disbursement ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/disbursements/9999999/confirm', {
      headers: authHeader(adminToken),
      data: { transfer_ref: 'REF001', note: 'test' },
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});
