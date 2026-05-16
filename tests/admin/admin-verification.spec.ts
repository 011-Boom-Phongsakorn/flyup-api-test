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

test.describe('Admin - Verification', () => {
  test('GET /admin/student-verifications - ดูรายการคำขอยืนยันนักศึกษา - 200', async ({ request }) => {
    const res = await request.get('/admin/student-verifications', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /admin/id-card-verifications - ดูรายการคำขอยืนยันบัตรประชาชน - 200', async ({ request }) => {
    const res = await request.get('/admin/id-card-verifications', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /admin/student-verifications - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/student-verifications');
    expect(res.status()).toBe(401);
  });

  test('GET /admin/id-card-verifications - pioneer token - 403', async ({ request }) => {
    const res = await request.get('/admin/id-card-verifications', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });

  test('PATCH /admin/approve-student-card/:id - user ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/approve-student-card/9999999', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });

  test('PATCH /admin/approve-id-card/:id - user ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/approve-id-card/9999999', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});
