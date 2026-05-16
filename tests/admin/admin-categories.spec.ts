import { test, expect } from '@playwright/test';
import { getAdminToken, getPioneerToken, authHeader } from '../../helpers/auth.helper';

let adminToken: string;
let pioneerToken: string;
let createdCategoryId: number;
const UNIQUE = Date.now();

test.beforeAll(async ({ request }) => {
  [adminToken, pioneerToken] = await Promise.all([
    getAdminToken(request),
    getPioneerToken(request),
  ]);
});

test.describe('POST /admin/categories', () => {
  test('สร้างหมวดหมู่ใหม่ - 200/201', async ({ request }) => {
    const res = await request.post('/admin/categories', {
      headers: authHeader(adminToken),
      data: { name: `Test Category ${UNIQUE}` },
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    createdCategoryId = body.data?.id;
  });

  test('ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/admin/categories', {
      headers: authHeader(adminToken),
      data: {},
    });
    expect([400, 422, 500]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/admin/categories', {
      data: { name: 'Test' },
    });
    expect(res.status()).toBe(401);
  });

  test('non-admin token - 403', async ({ request }) => {
    const res = await request.post('/admin/categories', {
      headers: authHeader(pioneerToken),
      data: { name: 'Test' },
    });
    expect(res.status()).toBe(403);
  });
});

test.describe('PUT /admin/categories/:id', () => {
  test('อัปเดตหมวดหมู่ - 200', async ({ request }) => {
    if (!createdCategoryId) test.skip();
    const res = await request.put(`/admin/categories/${createdCategoryId}`, {
      headers: authHeader(adminToken),
      data: { name: `Updated Category ${UNIQUE}` },
    });
    expect(res.status()).toBe(200);
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.put('/admin/categories/1', {
      data: { name: 'X' },
    });
    expect(res.status()).toBe(401);
  });

  test('หมวดหมู่ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.put('/admin/categories/9999999', {
      headers: authHeader(adminToken),
      data: { name: 'X' },
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

test.describe('DELETE /admin/categories/:id', () => {
  test('ลบหมวดหมู่ - 200/204', async ({ request }) => {
    if (!createdCategoryId) test.skip();
    const res = await request.delete(`/admin/categories/${createdCategoryId}`, {
      headers: authHeader(adminToken),
    });
    expect([200, 204]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.delete('/admin/categories/1');
    expect(res.status()).toBe(401);
  });

  test('หมวดหมู่ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.delete('/admin/categories/9999999', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 409, 500]).toContain(res.status());
  });
});
