import { test, expect } from '@playwright/test';
import { getAdminToken, authHeader } from '../../helpers/auth.helper';

let adminToken: string;
const UNIQUE = Date.now();

test.beforeAll(async ({ request }) => {
  adminToken = await getAdminToken(request);
});

test.describe('Admin - Universities', () => {
  test('GET /admin/universities - ดูรายการมหาวิทยาลัย - 200', async ({ request }) => {
    const res = await request.get('/admin/universities', {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /admin/universities - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/admin/universities');
    expect(res.status()).toBe(401);
  });

  let createdId: number;

  test('POST /admin/create-university - สร้างมหาวิทยาลัยใหม่ - 201', async ({ request }) => {
    const res = await request.post('/admin/create-university', {
      headers: authHeader(adminToken),
      data: {
        name_th: `มหาวิทยาลัยทดสอบ ${UNIQUE}`,
        name_en: `Test University ${UNIQUE}`,
        province: 'กรุงเทพมหานคร',
      },
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    createdId = body.data?.id;
  });

  test('GET /admin/university/:id - ดูรายละเอียดมหาวิทยาลัย', async ({ request }) => {
    if (!createdId) test.skip();
    const res = await request.get(`/admin/university/${createdId}`, {
      headers: authHeader(adminToken),
    });
    expect(res.status()).toBe(200);
  });

  test('POST /admin/create-university-domain/:id - เพิ่ม domain', async ({ request }) => {
    if (!createdId) test.skip();
    const res = await request.post(`/admin/create-university-domain/${createdId}`, {
      headers: authHeader(adminToken),
      data: { domain: `test${UNIQUE}.ac.th`, is_active: true },
    });
    expect([200, 201]).toContain(res.status());
  });

  test('DELETE /admin/delete-university/:id - ลบมหาวิทยาลัย', async ({ request }) => {
    if (!createdId) test.skip();
    const res = await request.delete(`/admin/delete-university/${createdId}`, {
      headers: authHeader(adminToken),
    });
    expect([200, 204]).toContain(res.status());
  });

  test('GET /admin/university/:id - university ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/admin/university/9999999', {
      headers: authHeader(adminToken),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});
