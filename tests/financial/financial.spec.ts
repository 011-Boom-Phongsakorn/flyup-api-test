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

// ─── GET /admin/financial/summary ─────────────────────────────────────────────

test.describe('GET /admin/financial/summary', () => {
  test('admin ดู financial summary - 200', async ({ request }) => {
    const res = await request.get('/admin/financial/summary', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.data).toHaveProperty('stripe');
    expect(body.data).toHaveProperty('disbursement');
    expect(body.data).toHaveProperty('refund');
    expect(body.data).toHaveProperty('platform');
  });

  test('stripe balance fields มีค่า - 200', async ({ request }) => {
    const res = await request.get('/admin/financial/summary', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.data.stripe).toHaveProperty('available');
    expect(body.data.stripe).toHaveProperty('pending');
  });

  test('disbursement stats fields มีค่า - 200', async ({ request }) => {
    const res = await request.get('/admin/financial/summary', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.data.disbursement).toHaveProperty('total_confirmed');
    expect(body.data.disbursement).toHaveProperty('total_pending');
    expect(body.data.disbursement).toHaveProperty('count_confirmed');
    expect(body.data.disbursement).toHaveProperty('count_pending');
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/financial/summary');
    expect(res.status()).toBe(401);
  });

  test('non-admin token - 403', async ({ request }) => {
    const res = await request.get('/admin/financial/summary', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });
});

// ─── GET /admin/financial/projects ────────────────────────────────────────────

test.describe('GET /admin/financial/projects', () => {
  test('admin ดู project financial overview - 200', async ({ request }) => {
    const res = await request.get('/admin/financial/projects', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
    expect(Array.isArray(body.data)).toBe(true);
  });

  test('แต่ละ project มี fields ถูกต้อง - 200', async ({ request }) => {
    const res = await request.get('/admin/financial/projects', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    if (body.data.length > 0) {
      const project = body.data[0];
      expect(project).toHaveProperty('project_id');
      expect(project).toHaveProperty('project_title');
      expect(project).toHaveProperty('state');
      expect(project).toHaveProperty('funding_goal');
      expect(project).toHaveProperty('phases');
      expect(Array.isArray(project.phases)).toBe(true);
    }
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/financial/projects');
    expect(res.status()).toBe(401);
  });

  test('non-admin token - 403', async ({ request }) => {
    const res = await request.get('/admin/financial/projects', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });
});
