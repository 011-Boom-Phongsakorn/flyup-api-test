import { test, expect } from '@playwright/test';

// ─── GET /auth/google ─────────────────────────────────────────────────────────
// Handler สร้าง state = role:nonce:hmac แล้ว redirect ไป Google OAuth URL

test.describe('GET /auth/google', () => {
  test('redirect ไป Google accounts - 302', async ({ request }) => {
    // maxRedirects: 0 หยุดก่อน follow redirect เพื่อตรวจ header
    const res = await request.get('/auth/google', { maxRedirects: 0 });
    expect([302, 303]).toContain(res.status());
    const location = res.headers()['location'] ?? '';
    expect(location).toContain('accounts.google.com');
  });

  test('role=pioneer - redirect URL มี state ที่ขึ้นต้นด้วย pioneer - 302', async ({ request }) => {
    const res = await request.get('/auth/google?role=pioneer', { maxRedirects: 0 });
    expect([302, 303]).toContain(res.status());
    const location = res.headers()['location'] ?? '';
    expect(location).toContain('accounts.google.com');
    // state embed ใน query param ของ Google redirect URL
    expect(location).toContain('state=');
    const url = new URL(location);
    const state = url.searchParams.get('state') ?? '';
    expect(state.startsWith('pioneer:')).toBe(true);
  });

  test('role=booster - redirect URL มี state ที่ขึ้นต้นด้วย booster - 302', async ({ request }) => {
    const res = await request.get('/auth/google?role=booster', { maxRedirects: 0 });
    expect([302, 303]).toContain(res.status());
    const location = res.headers()['location'] ?? '';
    const url = new URL(location);
    const state = url.searchParams.get('state') ?? '';
    expect(state.startsWith('booster:')).toBe(true);
  });

  test('role ไม่ถูกต้อง - fallback เป็น pending - 302', async ({ request }) => {
    const res = await request.get('/auth/google?role=hacker', { maxRedirects: 0 });
    expect([302, 303]).toContain(res.status());
    const location = res.headers()['location'] ?? '';
    const url = new URL(location);
    const state = url.searchParams.get('state') ?? '';
    // handler fallback role ไม่ถูกต้องเป็น "pending"
    expect(state.startsWith('pending:')).toBe(true);
  });

  test('ไม่มี role param - default pending - 302', async ({ request }) => {
    const res = await request.get('/auth/google', { maxRedirects: 0 });
    expect([302, 303]).toContain(res.status());
    const location = res.headers()['location'] ?? '';
    const url = new URL(location);
    const state = url.searchParams.get('state') ?? '';
    expect(state.startsWith('pending:')).toBe(true);
  });
});

// ─── GET /auth/google/callback ────────────────────────────────────────────────
// Handler validate state (role:nonce:hmac) ก่อน ถ้าผิด → redirect /login?error=oauth_failed

test.describe('GET /auth/google/callback', () => {
  test('ไม่มี state param - redirect ไป /login?error=oauth_failed', async ({ request }) => {
    const res = await request.get('/auth/google/callback', { maxRedirects: 0 });
    expect([302, 303]).toContain(res.status());
    const location = res.headers()['location'] ?? '';
    expect(location).toContain('error=oauth_failed');
  });

  test('state format ผิด (ไม่ใช่ role:nonce:sig) - redirect oauth_failed', async ({ request }) => {
    const res = await request.get('/auth/google/callback?state=badformat', { maxRedirects: 0 });
    expect([302, 303]).toContain(res.status());
    expect(res.headers()['location']).toContain('error=oauth_failed');
  });

  test('state role ไม่ถูกต้อง - redirect oauth_failed', async ({ request }) => {
    const res = await request.get(
      '/auth/google/callback?state=admin:somenonce:somesig',
      { maxRedirects: 0 },
    );
    expect([302, 303]).toContain(res.status());
    expect(res.headers()['location']).toContain('error=oauth_failed');
  });

  test('state signature ผิด (HMAC ไม่ match) - redirect oauth_failed', async ({ request }) => {
    // format ถูก (pioneer:nonce:sig) แต่ sig เป็น fake
    const res = await request.get(
      '/auth/google/callback?state=pioneer:randomnonce123:fakesignature999',
      { maxRedirects: 0 },
    );
    expect([302, 303]).toContain(res.status());
    expect(res.headers()['location']).toContain('error=oauth_failed');
  });

  test('ไม่มี code param - redirect oauth_failed', async ({ request }) => {
    // state format ถูก แต่ไม่มี code (Google ไม่ได้ grant)
    // ยังโดน reject ที่ signature check ก่อนอยู่แล้ว
    const res = await request.get(
      '/auth/google/callback?state=pioneer:nonce:badsig&code=',
      { maxRedirects: 0 },
    );
    expect([302, 303]).toContain(res.status());
    expect(res.headers()['location']).toContain('error=oauth_failed');
  });

  test('nonce หรือ sig เป็น empty string - redirect oauth_failed', async ({ request }) => {
    const res = await request.get(
      '/auth/google/callback?state=pioneer::',
      { maxRedirects: 0 },
    );
    expect([302, 303]).toContain(res.status());
    expect(res.headers()['location']).toContain('error=oauth_failed');
  });
});
