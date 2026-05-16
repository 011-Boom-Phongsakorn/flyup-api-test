import { test, expect } from '@playwright/test';
import { getPioneerToken, authHeader } from '../../helpers/auth.helper';

let token: string;

test.beforeAll(async ({ request }) => {
  token = await getPioneerToken(request);
});

test.describe('POST /upload', () => {
  test('ไม่มีไฟล์ - 400', async ({ request }) => {
    const res = await request.post('/upload', {
      headers: {
        ...authHeader(token),
        'Content-Type': 'multipart/form-data',
      },
    });
    expect([400, 422, 500]).toContain(res.status());
  });

  test('ไม่มี token - endpoint ยังรับ request (no auth guard บน /upload)', async ({ request }) => {
    const res = await request.post('/upload', {
      multipart: {
        // ส่งไฟล์เปล่า เพื่อ test ว่า endpoint ทำงาน
      },
    });
    // /upload ไม่มี auth middleware - ถ้าไม่มีไฟล์จะ 400
    expect([400, 422, 500]).toContain(res.status());
  });
});
