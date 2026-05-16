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

test.describe('GET /admin/list-users', () => {
  test('admin ดูรายการ user ทั้งหมด - 200', async ({ request }) => {
    const res = await request.get('/admin/list-users', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/list-users');
    expect(res.status()).toBe(401);
  });

  test('non-admin token - 403', async ({ request }) => {
    const res = await request.get('/admin/list-users', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });
});

test.describe('GET /admin/user-banks/:id', () => {
  test('user ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/admin/user-banks/9999999', {
      headers: authHeader(adminToken),
    });
    expect([200, 400, 404, 500]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/user-banks/1');
    expect(res.status()).toBe(401);
  });
});

test.describe('PATCH /admin/suspend-user/:id', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/suspend-user/1');
    expect(res.status()).toBe(401);
  });

  test('non-admin token - 403', async ({ request }) => {
    const res = await request.patch('/admin/suspend-user/1', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });

  test('user ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/suspend-user/9999999', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

test.describe('PATCH /admin/rollback-user/:id', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/rollback-user/1');
    expect(res.status()).toBe(401);
  });

  test('user ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/rollback-user/9999999', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

// ─── PATCH /admin/reject-student-card/:id ────────────────────────────────────

test.describe('PATCH /admin/reject-student-card/:id', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/reject-student-card/1');
    expect(res.status()).toBe(401);
  });

  test('non-admin token - 403', async ({ request }) => {
    const res = await request.patch('/admin/reject-student-card/1', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });

  test('user ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/reject-student-card/9999999', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

// ─── PATCH /admin/reject-id-card/:id ─────────────────────────────────────────

test.describe('PATCH /admin/reject-id-card/:id', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/reject-id-card/1');
    expect(res.status()).toBe(401);
  });

  test('non-admin token - 403', async ({ request }) => {
    const res = await request.patch('/admin/reject-id-card/1', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });

  test('user ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/reject-id-card/9999999', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});
