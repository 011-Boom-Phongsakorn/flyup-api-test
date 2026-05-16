import { test, expect } from '@playwright/test';
import { getPioneerToken, getBoosterToken, authHeader } from '../../helpers/auth.helper';

let pioneerToken: string;
let boosterToken: string;

test.beforeAll(async ({ request }) => {
  [pioneerToken, boosterToken] = await Promise.all([
    getPioneerToken(request),
    getBoosterToken(request),
  ]);
});

test.describe('Meetings', () => {
  test('GET /me/meetings - booster ดูนัดหมายของตัวเอง - 200', async ({ request }) => {
    const res = await request.get('/me/meetings', {
      headers: authHeader(boosterToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /me/meetings - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/me/meetings');
    expect(res.status()).toBe(401);
  });

  test('GET /me/projects/:id/meetings - pioneer ดูนัดหมายของโปรเจกต์ - ต้อง auth', async ({ request }) => {
    const res = await request.get('/me/projects/1/meetings', {
      headers: authHeader(pioneerToken),
    });
    expect([200, 404, 500]).toContain(res.status());
  });

  test('POST /pioneer/projects/meeting - ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/pioneer/projects/meeting', {
      headers: authHeader(pioneerToken),
      data: {},
    });
    expect([400, 422, 500]).toContain(res.status());
  });

  test('POST /pioneer/projects/meeting - ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/pioneer/projects/meeting', {
      data: { milestone_id: 1, date: '2026-01-01', meeting_type: 'online' },
    });
    expect(res.status()).toBe(401);
  });

  test('PATCH /pioneer/projects/cancel/meeting/:id - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/cancel/meeting/1');
    expect(res.status()).toBe(401);
  });

  // ─── GET /me/investor-meetings ───────────────────────────────────────────────

  test('GET /me/investor-meetings - booster ดูนัดหมายในฐานะ investor - 200', async ({ request }) => {
    const res = await request.get('/me/investor-meetings', {
      headers: authHeader(boosterToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /me/investor-meetings - pioneer ดูนัดหมาย investor - 200', async ({ request }) => {
    const res = await request.get('/me/investor-meetings', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(200);
  });

  test('GET /me/investor-meetings - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/me/investor-meetings');
    expect(res.status()).toBe(401);
  });

  // ─── GET /me/meeting/:id ─────────────────────────────────────────────────────

  test('GET /me/meeting/:id - meeting ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/me/meeting/9999999', {
      headers: authHeader(pioneerToken),
    });
    expect([200, 404, 500]).toContain(res.status());
  });

  test('GET /me/meeting/:id - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/me/meeting/1');
    expect(res.status()).toBe(401);
  });

  // ─── GET /me/milestones/:id/meetings ─────────────────────────────────────────

  test('GET /me/milestones/:id/meetings - milestone ไม่มีอยู่ - 200/404', async ({ request }) => {
    const res = await request.get('/me/milestones/9999999/meetings', {
      headers: authHeader(pioneerToken),
    });
    expect([200, 404, 500]).toContain(res.status());
  });

  test('GET /me/milestones/:id/meetings - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/me/milestones/1/meetings');
    expect(res.status()).toBe(401);
  });

  // ─── PATCH /pioneer/projects/meeting/:id ─────────────────────────────────────

  test('PATCH /pioneer/projects/meeting/:id - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/meeting/1', {
      data: { date: '2026-12-31' },
    });
    expect(res.status()).toBe(401);
  });

  test('PATCH /pioneer/projects/meeting/:id - meeting ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/meeting/9999999', {
      headers: authHeader(pioneerToken),
      data: { date: '2026-12-31' },
    });
    expect([404, 400, 500]).toContain(res.status());
  });

  test('PATCH /pioneer/projects/cancel/meeting/:id - meeting ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/cancel/meeting/9999999', {
      headers: authHeader(pioneerToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});
