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

test.describe('Admin - Milestones', () => {
  test('GET /admin/projects/milestones/submitted - ดูรายการรอ review - 200', async ({ request }) => {
    const res = await request.get('/admin/projects/milestones/submitted', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /admin/projects/milestones/submitted - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/projects/milestones/submitted');
    expect(res.status()).toBe(401);
  });

  test('GET /admin/projects/milestones/submitted - pioneer token - 403', async ({ request }) => {
    const res = await request.get('/admin/projects/milestones/submitted', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });

  test('GET /admin/projects/milestones/:id - milestone ไม่มี - 404', async ({ request }) => {
    const res = await request.get('/admin/projects/milestones/9999999', {
      headers: authHeader(adminToken),
    });
    expect([404, 400]).toContain(res.status());
  });

  test('PATCH /admin/projects/milestones/:id/approve - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/projects/milestones/1/approve');
    expect(res.status()).toBe(401);
  });

  test('PATCH /admin/projects/milestones/:id/reject - ต้องส่ง reason', async ({ request }) => {
    const res = await request.patch('/admin/projects/milestones/9999999/reject', {
      headers: authHeader(adminToken),
      data: {},
    });
    expect([400, 404, 422]).toContain(res.status());
  });
});
