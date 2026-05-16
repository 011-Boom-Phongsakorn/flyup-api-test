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

test.describe('Pioneer - Payouts', () => {
  test('GET /pioneer/payouts - ดูรายการการจ่ายเงิน - 200', async ({ request }) => {
    const res = await request.get('/pioneer/payouts', {
      headers: authHeader(pioneerToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /pioneer/payouts - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/pioneer/payouts');
    expect(res.status()).toBe(401);
  });

  test('GET /pioneer/payouts - booster token - 403/401', async ({ request }) => {
    const res = await request.get('/pioneer/payouts', {
      headers: authHeader(boosterToken),
    });
    expect([401, 403]).toContain(res.status());
  });
});
