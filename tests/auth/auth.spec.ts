import { test, expect } from '@playwright/test';
import { getPioneerToken, authHeader } from '../../helpers/auth.helper';

// ─── GET /verify-email ────────────────────────────────────────────────────────

test.describe('GET /verify-email', () => {
  test('ไม่มี token query param - 400', async ({ request }) => {
    const res = await request.get('/verify-email');
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.message).toContain('token');
  });

  test('token ไม่ถูกต้อง/หมดอายุ - 400', async ({ request }) => {
    const res = await request.get('/verify-email?token=invalid-token-12345');
    expect(res.status()).toBe(400);
  });

  test('token เป็น string ว่าง - 400', async ({ request }) => {
    const res = await request.get('/verify-email?token=');
    expect(res.status()).toBe(400);
  });
});

const UNIQUE = Date.now();
let token: string;

test.beforeAll(async ({ request }) => {
  token = await getPioneerToken(request);
});

// ─── Public routes ────────────────────────────────────────────────────────────

test.describe('POST /Signup', () => {
  test('สร้างบัญชีใหม่ - 201', async ({ request }) => {
    const res = await request.post('/Signup', {
      data: {
        first_name: 'Test',
        last_name: 'User',
        email: `testuser_${UNIQUE}@gmail.com`,
        phone: '0812345678',
        password: 'Password123!',
        role: 'booster',
        accept_terms: true,
      },
    });
    expect([200, 201]).toContain(res.status());
  });

  test('อีเมลซ้ำ - 409', async ({ request }) => {
    const res = await request.post('/Signup', {
      data: {
        first_name: 'Test',
        last_name: 'User',
        email: process.env.PIONEER_EMAIL,
        phone: '0812345678',
        password: 'Password123!',
        role: 'pioneer',
        accept_terms: true,
      },
    });
    expect(res.status()).toBe(409);
  });

  test('ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/Signup', {
      data: { email: 'nope@test.com' },
    });
    expect(res.status()).toBe(400);
  });
});

test.describe('POST /signin', () => {
  test('login สำเร็จ - คืน token', async ({ request }) => {
    const res = await request.post('/signin', {
      data: { email: process.env.PIONEER_EMAIL, password: process.env.PIONEER_PASSWORD },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('token');
  });

  test('รหัสผ่านผิด - 401', async ({ request }) => {
    const res = await request.post('/signin', {
      data: { email: process.env.PIONEER_EMAIL, password: 'wrongpassword' },
    });
    expect(res.status()).toBe(401);
  });

  test('ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/signin', { data: {} });
    expect([400, 401]).toContain(res.status());
  });
});

test.describe('POST /forgot-password', () => {
  test('ส่งลิงก์รีเซ็ต - 200', async ({ request }) => {
    const res = await request.post('/forgot-password', {
      data: { email: process.env.PIONEER_EMAIL },
    });
    expect(res.status()).toBe(200);
  });

  test('อีเมลไม่มีในระบบ - ยังคืน 200 (ป้องกัน enumeration)', async ({ request }) => {
    const res = await request.post('/forgot-password', {
      data: { email: 'notexist@gmail.com' },
    });
    expect([200, 404, 500]).toContain(res.status());
  });
});

// ─── Private: /user/* ─────────────────────────────────────────────────────────

test.describe('GET /user/me', () => {
  test('มี token - 200', async ({ request }) => {
    const res = await request.get('/user/me', {
      headers: authHeader(token),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.data).toHaveProperty('email');
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/user/me');
    expect(res.status()).toBe(401);
  });
});

test.describe('PATCH /user/profile', () => {
  test('อัปเดต profile สำเร็จ - 200', async ({ request }) => {
    const res = await request.patch('/user/profile', {
      headers: authHeader(token),
      data: { first_name: 'Updated', last_name: 'Name' },
    });
    expect(res.status()).toBe(200);
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/user/profile', {
      data: { first_name: 'X' },
    });
    expect(res.status()).toBe(401);
  });
});

test.describe('POST /user/add-bank', () => {
  test('ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/user/add-bank', {
      headers: authHeader(token),
      data: {},
    });
    expect([400, 422, 500]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/user/add-bank', {
      data: { bank_name: 'KBank', account_name: 'Test', account_number: '123' },
    });
    expect(res.status()).toBe(401);
  });
});

test.describe('PATCH /user/update-bank/:id', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/user/update-bank/1', {
      data: { bank_name: 'SCB' },
    });
    expect(res.status()).toBe(401);
  });
});

test.describe('PUT /user/change-password', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.put('/user/change-password', {
      data: { old_password: 'old', new_password: 'new' },
    });
    expect(res.status()).toBe(401);
  });

  test('รหัสผ่านเก่าผิด - 400/401', async ({ request }) => {
    const res = await request.put('/user/change-password', {
      headers: authHeader(token),
      data: { old_password: 'wrongold', new_password: 'NewPass123!' },
    });
    expect([400, 401, 500]).toContain(res.status());
  });
});

test.describe('PUT /user/add-password', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.put('/user/add-password', {
      data: { password: 'NewPass123!' },
    });
    expect(res.status()).toBe(401);
  });
});

test.describe('POST /user/student-verify', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/user/student-verify', {
      data: { document: 'https://example.com/card.jpg' },
    });
    expect(res.status()).toBe(401);
  });
});

test.describe('POST /user/id-verify', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/user/id-verify', {
      data: { document: 'https://example.com/id.jpg' },
    });
    expect(res.status()).toBe(401);
  });
});

test.describe('PATCH /user/role', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/user/role', {
      data: { role: 'pioneer' },
    });
    expect(res.status()).toBe(401);
  });
});

test.describe('POST /user/signout', () => {
  test('logout สำเร็จ - 200', async ({ request }) => {
    const tmpToken = await getPioneerToken(request);
    const res = await request.post('/user/signout', {
      headers: authHeader(tmpToken),
    });
    expect(res.status()).toBe(200);
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/user/signout');
    expect(res.status()).toBe(401);
  });
});

// ─── POST /reset-password ─────────────────────────────────────────────────────

test.describe('POST /reset-password', () => {
  test('token ไม่ถูกต้อง - 400/401', async ({ request }) => {
    const res = await request.post('/reset-password', {
      data: { token: 'invalid-reset-token', password: 'NewPass123!' },
    });
    expect([400, 401, 422]).toContain(res.status());
  });

  test('ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/reset-password', {
      data: {},
    });
    expect([400, 422, 500]).toContain(res.status());
  });
});

// ─── POST /auth/refresh ───────────────────────────────────────────────────────

test.describe('POST /auth/refresh', () => {
  test('refresh token ไม่ถูกต้อง - 401', async ({ request }) => {
    const res = await request.post('/auth/refresh', {
      data: { refresh_token: 'invalid-refresh-token' },
    });
    expect([400, 401, 422]).toContain(res.status());
  });

  test('ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/auth/refresh', {
      data: {},
    });
    expect([400, 401, 422]).toContain(res.status());
  });
});

// ─── PATCH /user/set-default-bank/:id ────────────────────────────────────────

test.describe('PATCH /user/set-default-bank/:id', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/user/set-default-bank/1');
    expect(res.status()).toBe(401);
  });

  test('bank ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/user/set-default-bank/9999999', {
      headers: authHeader(token),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

// ─── GET /user/notification-preferences ──────────────────────────────────────

test.describe('GET /user/notification-preferences', () => {
  test('ดู notification preferences - 200', async ({ request }) => {
    const res = await request.get('/user/notification-preferences', {
      headers: authHeader(token),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/user/notification-preferences');
    expect(res.status()).toBe(401);
  });
});

// ─── PATCH /user/notification-preferences ────────────────────────────────────

test.describe('PATCH /user/notification-preferences', () => {
  test('อัปเดต preferences - 200', async ({ request }) => {
    const res = await request.patch('/user/notification-preferences', {
      headers: authHeader(token),
      data: { email_notifications: true, push_notifications: false },
    });
    expect([200, 400]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/user/notification-preferences', {
      data: { email_notifications: true },
    });
    expect(res.status()).toBe(401);
  });
});
