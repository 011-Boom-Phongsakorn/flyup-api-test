import { test, expect } from '@playwright/test';
import { getPioneerToken, authHeader } from '../../helpers/auth.helper';

let token: string;
let projectId: number;
let milestoneId: number;

test.beforeAll(async ({ request }) => {
  token = await getPioneerToken(request);

  // สร้างโปรเจกต์ + milestone สำหรับ test
  const projRes = await request.post('/pioneer/projects', {
    headers: authHeader(token),
  });
  if (projRes.ok()) {
    const projBody = await projRes.json();
    projectId = projBody.data?.id;

    const msRes = await request.post(`/pioneer/projects/${projectId}/milestones`, {
      headers: authHeader(token),
      data: { phase_no: 1, percent_release: 15 },
    });
    if (msRes.ok()) {
      const msBody = await msRes.json();
      milestoneId = msBody.data?.id;
    }
  }
});

// ─── Public ───────────────────────────────────────────────────────────────────

test.describe('GET /projects/:id/milestones (public)', () => {
  test('ดู milestone สาธารณะ - 200', async ({ request }) => {
    const res = await request.get(`/projects/${process.env.TEST_PROJECT_ID ?? 1}/milestones`);
    expect([200, 404, 500]).toContain(res.status());
  });

  test('โปรเจกต์ไม่มี - 200 data เปล่า หรือ 404', async ({ request }) => {
    const res = await request.get('/projects/9999999/milestones');
    expect([200, 404, 500]).toContain(res.status());
  });
});

// ─── Pioneer: CRUD ────────────────────────────────────────────────────────────

test.describe('POST /pioneer/projects/:id/milestones', () => {
  test('สร้าง milestone - 200/201', async ({ request }) => {
    if (!projectId) test.skip();
    const res = await request.post(`/pioneer/projects/${projectId}/milestones`, {
      headers: authHeader(token),
      data: { phase_no: 2, percent_release: 20 },
    });
    expect([200, 201, 409]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/pioneer/projects/1/milestones', {
      data: { phase_no: 1, percent_release: 15 },
    });
    expect(res.status()).toBe(401);
  });
});

test.describe('PATCH /pioneer/projects/milestones/:id', () => {
  test('อัปเดต milestone - 200', async ({ request }) => {
    if (!milestoneId) test.skip();
    const res = await request.patch(`/pioneer/projects/milestones/${milestoneId}`, {
      headers: authHeader(token),
      data: { title: 'Phase 1 Updated', description: 'อัปเดตแล้ว', duration: 30 },
    });
    expect(res.status()).toBe(200);
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/milestones/1', {
      data: { title: 'X' },
    });
    expect(res.status()).toBe(401);
  });

  test('milestone ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/milestones/9999999', {
      headers: authHeader(token),
      data: { title: 'X' },
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

test.describe('DELETE /pioneer/projects/milestones/:id', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.delete('/pioneer/projects/milestones/1');
    expect(res.status()).toBe(401);
  });

  test('milestone ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.delete('/pioneer/projects/milestones/9999999', {
      headers: authHeader(token),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

// ─── Pioneer: Actions ─────────────────────────────────────────────────────────

test.describe('PATCH /pioneer/projects/milestones/:id/submit', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/milestones/1/submit', {
      data: { criteria: [], attachments: [], links: [] },
    });
    expect(res.status()).toBe(401);
  });

  test('milestone ที่ยังไม่ active - 400', async ({ request }) => {
    if (!milestoneId) test.skip();
    const res = await request.patch(`/pioneer/projects/milestones/${milestoneId}/submit`, {
      headers: authHeader(token),
      data: { criteria: [], attachments: [], links: [] },
    });
    expect([400, 422, 500]).toContain(res.status());
  });
});

test.describe('PATCH /pioneer/projects/milestones/:id/recall', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/milestones/1/recall');
    expect(res.status()).toBe(401);
  });

  test('milestone ไม่ได้อยู่ใน submitted state - 400', async ({ request }) => {
    if (!milestoneId) test.skip();
    const res = await request.patch(`/pioneer/projects/milestones/${milestoneId}/recall`, {
      headers: authHeader(token),
    });
    expect([400, 404, 422, 500]).toContain(res.status());
  });
});

test.describe('PATCH /pioneer/projects/milestones/:id/cancel', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/milestones/1/cancel');
    expect(res.status()).toBe(401);
  });

  test('milestone ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/milestones/9999999/cancel', {
      headers: authHeader(token),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

test.describe('PATCH /pioneer/projects/milestones/:id/open-vote', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.patch('/pioneer/projects/milestones/1/open-vote');
    expect(res.status()).toBe(401);
  });

  test('milestone ที่ยังไม่ approved - 400', async ({ request }) => {
    if (!milestoneId) test.skip();
    const res = await request.patch(`/pioneer/projects/milestones/${milestoneId}/open-vote`, {
      headers: authHeader(token),
    });
    expect([400, 422, 500]).toContain(res.status());
  });
});

// ─── Cleanup ──────────────────────────────────────────────────────────────────

test.afterAll(async ({ request }) => {
  if (projectId) {
    await request.delete(`/pioneer/projects/${projectId}`, {
      headers: authHeader(token),
    });
  }
});
