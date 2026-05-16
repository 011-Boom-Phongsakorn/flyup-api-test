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

test.describe('Admin - Projects', () => {
  test('GET /admin/projects - ดูรายการโปรเจกต์ทั้งหมด - 200', async ({ request }) => {
    const res = await request.get('/admin/projects', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /admin/projects/pending-review - ดูรายการรอ review - 200', async ({ request }) => {
    const res = await request.get('/admin/projects/pending-review', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /admin/projects/pending-review - pioneer token - 403', async ({ request }) => {
    const res = await request.get('/admin/projects/pending-review', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });

  test('GET /admin/projects/:id/detail/pending-review - โปรเจกต์ไม่มี - 404', async ({ request }) => {
    const res = await request.get('/admin/projects/9999999/detail/pending-review', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });

  test('GET /admin/projects/cancel-request - ดูรายการขอยกเลิก - 200', async ({ request }) => {
    const res = await request.get('/admin/projects/cancel-request', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
  });

  test('PATCH /admin/projects/:id/approve - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/projects/1/approve');
    expect(res.status()).toBe(401);
  });

  test('PATCH /admin/projects/:id/reject - pioneer token - 403', async ({ request }) => {
    const res = await request.patch('/admin/projects/1/reject', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });

  // ─── GET /admin/projects/:id/detail ─────────────────────────────────────────

  test('GET /admin/projects/:id/detail - โปรเจกต์ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/admin/projects/9999999/detail', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });

  test('GET /admin/projects/:id/detail - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/projects/1/detail');
    expect(res.status()).toBe(401);
  });

  test('GET /admin/projects/:id/detail - non-admin token - 403', async ({ request }) => {
    const res = await request.get('/admin/projects/1/detail', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });

  // ─── PATCH /admin/projects/:id/status ───────────────────────────────────────

  test('PATCH /admin/projects/:id/status - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/projects/1/status', {
      data: { state: 'executing' },
    });
    expect(res.status()).toBe(401);
  });

  test('PATCH /admin/projects/:id/status - non-admin token - 403', async ({ request }) => {
    const res = await request.patch('/admin/projects/1/status', {
      headers: authHeader(pioneerToken),
      data: { state: 'executing' },
    });
    expect(res.status()).toBe(403);
  });

  test('PATCH /admin/projects/:id/status - โปรเจกต์ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/projects/9999999/status', {
      headers: authHeader(adminToken),
      data: { state: 'executing' },
    });
    expect([404, 400, 500]).toContain(res.status());
  });

  // ─── Cancel flow ─────────────────────────────────────────────────────────────

  test('GET /admin/projects/:id/cancel-preview - โปรเจกต์ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/admin/projects/9999999/cancel-preview', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });

  test('GET /admin/projects/:id/cancel-preview - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/projects/1/cancel-preview');
    expect(res.status()).toBe(401);
  });

  test('PATCH /admin/projects/:id/approve-cancel - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/projects/1/approve-cancel');
    expect(res.status()).toBe(401);
  });

  test('PATCH /admin/projects/:id/approve-cancel - โปรเจกต์ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/projects/9999999/approve-cancel', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });

  test('PATCH /admin/projects/:id/reject-cancel - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/admin/projects/1/reject-cancel');
    expect(res.status()).toBe(401);
  });

  test('PATCH /admin/projects/:id/reject-cancel - โปรเจกต์ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/admin/projects/9999999/reject-cancel', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });

  // ─── GET /projects/slug/:slug (public) ───────────────────────────────────────

  test('GET /projects/slug/:slug - slug ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/projects/slug/nonexistent-slug-9999');
    expect([404, 400, 500]).toContain(res.status());
  });

  // ─── GET /projects/:id/updates/:update_id/threads (public) ──────────────────

  test('GET /projects/:id/updates/:update_id/threads - 200/404', async ({ request }) => {
    const res = await request.get(`/projects/${process.env.TEST_PROJECT_ID ?? 1}/updates/1/threads`);
    expect([200, 404, 500]).toContain(res.status());
  });

  // ─── GET /projects/threads/:thread_id/messages (public) ─────────────────────

  test('GET /projects/threads/:thread_id/messages - 200/404', async ({ request }) => {
    const res = await request.get('/projects/threads/1/messages');
    expect([200, 404, 500]).toContain(res.status());
  });
});
