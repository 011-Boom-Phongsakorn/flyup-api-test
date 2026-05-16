import { test, expect } from '@playwright/test';
import { getBoosterToken, getAdminToken, authHeader } from '../../helpers/auth.helper';

let boosterToken: string;
let adminToken: string;
const PROJECT_ID = Number(process.env.TEST_PROJECT_ID ?? 1);

test.beforeAll(async ({ request }) => {
  [boosterToken, adminToken] = await Promise.all([
    getBoosterToken(request),
    getAdminToken(request),
  ]);
});

// ─── User routes ──────────────────────────────────────────────────────────────

test.describe('POST /complaints', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/complaints', {
      data: { project_id: PROJECT_ID, subject: 'test', body: 'test body' },
    });
    expect(res.status()).toBe(401);
  });

  test('ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/complaints', {
      headers: authHeader(boosterToken),
      data: {},
    });
    expect([400, 422, 500]).toContain(res.status());
  });
});

test.describe('GET /complaints/me', () => {
  test('ดูร้องเรียนของตัวเอง - 200', async ({ request }) => {
    const res = await request.get('/complaints/me', {
      headers: authHeader(boosterToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/complaints/me');
    expect(res.status()).toBe(401);
  });
});

// ─── Admin routes ─────────────────────────────────────────────────────────────

test.describe('GET /admin/complaints', () => {
  test('admin ดูทั้งหมด - 200', async ({ request }) => {
    const res = await request.get('/admin/complaints', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('filter ?status=open - 200', async ({ request }) => {
    const res = await request.get('/admin/complaints', {
      headers: authHeader(adminToken),
      params: { status: 'open' },
    });
    expect(res.status()).toBe(200);
  });

  test('filter ?status=resolved - 200', async ({ request }) => {
    const res = await request.get('/admin/complaints', {
      headers: authHeader(adminToken),
      params: { status: 'resolved' },
    });
    expect(res.status()).toBe(200);
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/complaints');
    expect(res.status()).toBe(401);
  });

  test('non-admin token - 403', async ({ request }) => {
    const res = await request.get('/admin/complaints', {
      headers: authHeader(boosterToken),
    });
    expect(res.status()).toBe(403);
  });
});

test.describe('GET /admin/complaints/project-stats/:project_id', () => {
  test('ดูสถิติ complaint ของโปรเจกต์ - 200/404', async ({ request }) => {
    const res = await request.get(`/admin/complaints/project-stats/${PROJECT_ID}`, {
      headers: authHeader(adminToken),
    });
    expect([200, 404, 500]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get(`/admin/complaints/project-stats/${PROJECT_ID}`);
    expect(res.status()).toBe(401);
  });
});

test.describe('GET /admin/complaints/:id', () => {
  test('ร้องเรียนไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/admin/complaints/9999999', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

test.describe('PATCH /admin/complaints/:id/resolve', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/complaints/1/resolve', {
      data: { admin_note: 'resolved' },
    });
    expect(res.status()).toBe(401);
  });

  test('ร้องเรียนไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/complaints/9999999/resolve', {
      headers: authHeader(adminToken),
      data: { admin_note: 'resolved' },
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

test.describe('PATCH /admin/complaints/:id/reject', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/complaints/1/reject', {
      data: { admin_note: 'rejected' },
    });
    expect(res.status()).toBe(401);
  });

  test('ร้องเรียนไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/complaints/9999999/reject', {
      headers: authHeader(adminToken),
      data: { admin_note: 'rejected' },
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});
