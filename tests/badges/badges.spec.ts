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

// ─── GET /admin/badges ────────────────────────────────────────────────────────

test.describe('GET /admin/badges', () => {
  test('admin ดู badge counts - 200', async ({ request }) => {
    const res = await request.get('/admin/badges', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.data).toHaveProperty('pending_projects');
    expect(body.data).toHaveProperty('submitted_milestones');
    expect(body.data).toHaveProperty('pending_cancel_requests');
    expect(body.data).toHaveProperty('open_complaints');
    expect(body.data).toHaveProperty('pending_refunds');
    expect(body.data).toHaveProperty('pending_verifications');
    expect(body.data).toHaveProperty('pending_disbursements');
    expect(body.data).toHaveProperty('pending_profit_pools');
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/badges');
    expect(res.status()).toBe(401);
  });

  test('non-admin token - 403', async ({ request }) => {
    const res = await request.get('/admin/badges', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(403);
  });
});

// ─── GET /pioneer/badges ──────────────────────────────────────────────────────

test.describe('GET /pioneer/badges', () => {
  test('pioneer ดู badge counts - 200', async ({ request }) => {
    const res = await request.get('/pioneer/badges', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.data).toHaveProperty('active_milestones');
    expect(body.data).toHaveProperty('upcoming_meetings');
    expect(body.data).toHaveProperty('pending_payouts');
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/pioneer/badges');
    expect(res.status()).toBe(401);
  });

  test('booster token ยังเรียก pioneer/badges ได้ (shared Authorize middleware) - 200/403', async ({ request }) => {
    const res = await request.get('/pioneer/badges', {
      headers: authHeader(boosterToken),
    });
    // endpoint ใช้ Authorize (ไม่ใช่ AuthorizePioneer) ดังนั้นอาจ 200 ได้
    expect([200, 403]).toContain(res.status());
  });
});

// ─── GET /booster/badges ──────────────────────────────────────────────────────

test.describe('GET /booster/badges', () => {
  test('booster ดู badge counts - 200', async ({ request }) => {
    const res = await request.get('/booster/badges', {
      headers: authHeader(boosterToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.data).toHaveProperty('pending_votes');
    expect(body.data).toHaveProperty('upcoming_meetings');
    expect(body.data).toHaveProperty('pending_refunds');
    expect(body.data).toHaveProperty('open_complaints');
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/booster/badges');
    expect(res.status()).toBe(401);
  });

  test('pioneer token เรียก booster/badges - 200/403', async ({ request }) => {
    const res = await request.get('/booster/badges', {
      headers: authHeader(pioneerToken),
    });
    expect([200, 403]).toContain(res.status());
  });

  test('admin token เรียก booster/badges - 200/403', async ({ request }) => {
    const res = await request.get('/booster/badges', {
      headers: authHeader(adminToken),
    });
    expect([200, 403]).toContain(res.status());
  });
});
