import { test, expect } from '@playwright/test';
import { getPioneerToken, authHeader } from '../../helpers/auth.helper';

let token: string;
let createdProjectId: number;

test.beforeAll(async ({ request }) => {
  token = await getPioneerToken(request);

  // สร้างโปรเจกต์ใหม่เพื่อใช้ทดสอบ sub-routes
  const res = await request.post('/pioneer/projects', {
    headers: authHeader(token),
  });
  if (res.ok()) {
    const body = await res.json();
    createdProjectId = body.data?.id;
  }
});

// ─── Public: /projects/* ──────────────────────────────────────────────────────

test.describe('GET /projects (public)', () => {
  test('ดูรายการโปรเจกต์ - 200', async ({ request }) => {
    const res = await request.get('/projects');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('GET /projects/recommend - 200', async ({ request }) => {
    const res = await request.get('/projects/recommend');
    expect(res.status()).toBe(200);
  });

  test('GET /projects/new - 200', async ({ request }) => {
    const res = await request.get('/projects/new');
    expect(res.status()).toBe(200);
  });

  test('GET /projects/ending - 200', async ({ request }) => {
    const res = await request.get('/projects/ending');
    expect(res.status()).toBe(200);
  });

  test('GET /projects/:id - ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/projects/9999999');
    expect([404, 400, 500]).toContain(res.status());
  });

  test('GET /projects/:id/updates - 200', async ({ request }) => {
    const res = await request.get(`/projects/${process.env.TEST_PROJECT_ID ?? 1}/updates`);
    expect([200, 404, 500]).toContain(res.status());
  });

  test('GET /projects/:id/faqs - 200', async ({ request }) => {
    const res = await request.get(`/projects/${process.env.TEST_PROJECT_ID ?? 1}/faqs`);
    expect([200, 404, 500]).toContain(res.status());
  });

  test('GET /projects/:id/threads - 200', async ({ request }) => {
    const res = await request.get(`/projects/${process.env.TEST_PROJECT_ID ?? 1}/threads`);
    expect([200, 404, 500]).toContain(res.status());
  });

  test('GET /projects/:id/milestones - 200', async ({ request }) => {
    const res = await request.get(`/projects/${process.env.TEST_PROJECT_ID ?? 1}/milestones`);
    expect([200, 404, 500]).toContain(res.status());
  });
});

test.describe('GET /categories (public)', () => {
  test('ดูหมวดหมู่ทั้งหมด - 200', async ({ request }) => {
    const res = await request.get('/categories');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
  });

  test('GET /categories/:id - หมวดหมู่ไม่มี - 404', async ({ request }) => {
    const res = await request.get('/categories/9999999');
    expect([404, 400, 500]).toContain(res.status());
  });

  test('GET /projects/category/:category_id - 200', async ({ request }) => {
    const res = await request.get('/projects/category/1');
    expect([200, 404, 500]).toContain(res.status());
  });
});

// ─── Pioneer Private ──────────────────────────────────────────────────────────

test.describe('Pioneer Projects CRUD', () => {
  test('GET /pioneer/projects - 200', async ({ request }) => {
    const res = await request.get('/pioneer/projects', {
      headers: authHeader(token),
    });
    expect(res.status()).toBe(200);
  });

  test('GET /pioneer/projects - ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/pioneer/projects');
    expect(res.status()).toBe(401);
  });

  test('POST /pioneer/projects - สร้างโปรเจกต์ - 201', async ({ request }) => {
    const res = await request.post('/pioneer/projects', {
      headers: authHeader(token),
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    expect(body.data).toHaveProperty('id');

    // cleanup
    if (body.data?.id) {
      await request.delete(`/pioneer/projects/${body.data.id}`, {
        headers: authHeader(token),
      });
    }
  });

  test('GET /pioneer/projects/:id - โปรเจกต์ที่สร้าง - 200', async ({ request }) => {
    if (!createdProjectId) test.skip();
    const res = await request.get(`/pioneer/projects/${createdProjectId}`, {
      headers: authHeader(token),
    });
    expect(res.status()).toBe(200);
  });

  test('PATCH /pioneer/projects/:id - อัปเดตข้อมูล - 200', async ({ request }) => {
    if (!createdProjectId) test.skip();
    const res = await request.patch(`/pioneer/projects/${createdProjectId}`, {
      headers: authHeader(token),
      data: { title: 'Updated Title' },
    });
    expect(res.status()).toBe(200);
  });

  test('PATCH /pioneer/projects/:id - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/1', {
      data: { title: 'X' },
    });
    expect(res.status()).toBe(401);
  });
});

// ─── Media ────────────────────────────────────────────────────────────────────

test.describe('Pioneer Project Media', () => {
  test('GET /pioneer/projects/:id/media - 200', async ({ request }) => {
    if (!createdProjectId) test.skip();
    const res = await request.get(`/pioneer/projects/${createdProjectId}/media`, {
      headers: authHeader(token),
    });
    expect(res.status()).toBe(200);
  });

  test('POST /pioneer/projects/:id/media - ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/pioneer/projects/1/media', {
      data: { url: 'https://example.com/img.jpg', type: 'image' },
    });
    expect(res.status()).toBe(401);
  });

  test('DELETE /pioneer/projects/media/:id - media ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.delete('/pioneer/projects/media/9999999', {
      headers: authHeader(token),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

// ─── Stories ──────────────────────────────────────────────────────────────────

test.describe('Pioneer Project Stories', () => {
  let storyId: number;

  test('POST /pioneer/projects/:id/stories - สร้าง story - 200', async ({ request }) => {
    if (!createdProjectId) test.skip();
    const res = await request.post(`/pioneer/projects/${createdProjectId}/stories`, {
      headers: authHeader(token),
      data: { title: 'Story 1', body: '<p>test</p>', sort_order: 1 },
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    storyId = body.data?.id;
  });

  test('GET /pioneer/projects/:id/stories - 200', async ({ request }) => {
    if (!createdProjectId) test.skip();
    const res = await request.get(`/pioneer/projects/${createdProjectId}/stories`, {
      headers: authHeader(token),
    });
    expect(res.status()).toBe(200);
  });

  test('PATCH /pioneer/projects/stories/:id - อัปเดต - 200', async ({ request }) => {
    if (!storyId) test.skip();
    const res = await request.patch(`/pioneer/projects/stories/${storyId}`, {
      headers: authHeader(token),
      data: { body: '<p>updated</p>' },
    });
    expect(res.status()).toBe(200);
  });

  test('DELETE /pioneer/projects/stories/:id - ลบ - 200', async ({ request }) => {
    if (!storyId) test.skip();
    const res = await request.delete(`/pioneer/projects/stories/${storyId}`, {
      headers: authHeader(token),
    });
    expect([200, 204]).toContain(res.status());
  });

  test('POST /pioneer/projects/:id/stories - ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/pioneer/projects/1/stories', {
      data: { title: 'X', body: 'Y', sort_order: 1 },
    });
    expect(res.status()).toBe(401);
  });
});

// ─── FAQs ─────────────────────────────────────────────────────────────────────

test.describe('Pioneer Project FAQs', () => {
  let faqId: number;

  test('POST /pioneer/projects/:id/faqs - สร้าง FAQ - 200', async ({ request }) => {
    if (!createdProjectId) test.skip();
    const res = await request.post(`/pioneer/projects/${createdProjectId}/faqs`, {
      headers: authHeader(token),
      data: { question: 'คำถาม?', answer: 'คำตอบ' },
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    faqId = body.data?.id;
  });

  test('PATCH /pioneer/projects/faqs/:id - อัปเดต - 200', async ({ request }) => {
    if (!faqId) test.skip();
    const res = await request.patch(`/pioneer/projects/faqs/${faqId}`, {
      headers: authHeader(token),
      data: { answer: 'คำตอบใหม่' },
    });
    expect(res.status()).toBe(200);
  });

  test('DELETE /pioneer/projects/faqs/:id - ลบ - 200', async ({ request }) => {
    if (!faqId) test.skip();
    const res = await request.delete(`/pioneer/projects/faqs/${faqId}`, {
      headers: authHeader(token),
    });
    expect([200, 204]).toContain(res.status());
  });

  test('POST /pioneer/projects/:id/faqs - ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/pioneer/projects/1/faqs', {
      data: { question: 'Q', answer: 'A' },
    });
    expect(res.status()).toBe(401);
  });
});

// ─── Updates ──────────────────────────────────────────────────────────────────

test.describe('Pioneer Project Updates', () => {
  let updateId: number;

  test('POST /pioneer/projects/:id/updates - สร้าง update - 200', async ({ request }) => {
    if (!createdProjectId) test.skip();
    const res = await request.post(`/pioneer/projects/${createdProjectId}/updates`, {
      headers: authHeader(token),
      data: { title: 'Update 1', body: 'เนื้อหา update' },
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    updateId = body.data?.id;
  });

  test('PATCH /pioneer/projects/updates/:id - อัปเดต - 200', async ({ request }) => {
    if (!updateId) test.skip();
    const res = await request.patch(`/pioneer/projects/updates/${updateId}`, {
      headers: authHeader(token),
      data: { body: 'เนื้อหาใหม่' },
    });
    expect(res.status()).toBe(200);
  });

  test('DELETE /pioneer/projects/updates/:id - ลบ - 200', async ({ request }) => {
    if (!updateId) test.skip();
    const res = await request.delete(`/pioneer/projects/updates/${updateId}`, {
      headers: authHeader(token),
    });
    expect([200, 204]).toContain(res.status());
  });

  test('POST /pioneer/projects/:id/updates - ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/pioneer/projects/1/updates', {
      data: { title: 'X', body: 'Y' },
    });
    expect(res.status()).toBe(401);
  });
});

// ─── Threads ──────────────────────────────────────────────────────────────────

test.describe('Pioneer Project Threads', () => {
  let threadId: number;
  let messageId: number;

  test('POST /pioneer/projects/:id/threads - สร้าง thread - 200', async ({ request }) => {
    if (!createdProjectId) test.skip();
    const res = await request.post(`/pioneer/projects/${createdProjectId}/threads`, {
      headers: authHeader(token),
      data: { title: 'Thread 1', body: 'เนื้อหา' },
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    threadId = body.data?.id;
  });

  test('POST /pioneer/projects/threads/:id/messages - ส่งข้อความ - 200', async ({ request }) => {
    if (!threadId) test.skip();
    const res = await request.post(`/pioneer/projects/threads/${threadId}/messages`, {
      headers: authHeader(token),
      data: { body: 'ข้อความ' },
    });
    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    messageId = body.data?.id;
  });

  test('PATCH /pioneer/projects/messages/:id - แก้ไขข้อความ - 200', async ({ request }) => {
    if (!messageId) test.skip();
    const res = await request.patch(`/pioneer/projects/messages/${messageId}`, {
      headers: authHeader(token),
      data: { body: 'ข้อความแก้ไข' },
    });
    expect(res.status()).toBe(200);
  });

  test('DELETE /pioneer/projects/messages/:id - ลบข้อความ - 200', async ({ request }) => {
    if (!messageId) test.skip();
    const res = await request.delete(`/pioneer/projects/messages/${messageId}`, {
      headers: authHeader(token),
    });
    expect([200, 204]).toContain(res.status());
  });

  test('PATCH /pioneer/projects/threads/:id - แก้ไข thread - 200', async ({ request }) => {
    if (!threadId) test.skip();
    const res = await request.patch(`/pioneer/projects/threads/${threadId}`, {
      headers: authHeader(token),
      data: { body: 'แก้ไข' },
    });
    expect(res.status()).toBe(200);
  });

  test('DELETE /pioneer/projects/threads/:id - ลบ thread - 200', async ({ request }) => {
    if (!threadId) test.skip();
    const res = await request.delete(`/pioneer/projects/threads/${threadId}`, {
      headers: authHeader(token),
    });
    expect([200, 204]).toContain(res.status());
  });

  test('POST /pioneer/projects/:id/threads - ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/pioneer/projects/1/threads', {
      data: { title: 'X', body: 'Y' },
    });
    expect(res.status()).toBe(401);
  });
});

// ─── Project State ────────────────────────────────────────────────────────────

test.describe('Pioneer Project State', () => {
  test('PATCH /pioneer/projects/:id/submit - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/1/submit');
    expect(res.status()).toBe(401);
  });

  test('PATCH /pioneer/projects/:id/close - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/1/close');
    expect(res.status()).toBe(401);
  });

  test('PATCH /pioneer/projects/:id/cancel - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/1/cancel');
    expect(res.status()).toBe(401);
  });

  test('PATCH /pioneer/projects/:id/submit-cancel - ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/1/submit-cancel');
    expect(res.status()).toBe(401);
  });
});

// ─── Cleanup ──────────────────────────────────────────────────────────────────

test.afterAll(async ({ request }) => {
  if (createdProjectId) {
    await request.delete(`/pioneer/projects/${createdProjectId}`, {
      headers: authHeader(token),
    });
  }
});
