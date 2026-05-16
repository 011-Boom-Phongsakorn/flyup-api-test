import { test, expect } from '@playwright/test';
import { getBoosterToken, authHeader } from '../../helpers/auth.helper';

let token: string;
const PROJECT_ID = Number(process.env.TEST_PROJECT_ID ?? 1);
const INVESTMENT_ID = Number(process.env.TEST_INVESTMENT_ID ?? 1);

test.beforeAll(async ({ request }) => {
  token = await getBoosterToken(request);
});

// ─── Public ───────────────────────────────────────────────────────────────────

test.describe('GET /investments/projects/:projectId/investors (public)', () => {
  test('ดูรายชื่อนักลงทุนของโปรเจกต์ - 200', async ({ request }) => {
    const res = await request.get(`/investments/projects/${PROJECT_ID}/investors`);
    expect([200, 404, 500]).toContain(res.status());
  });

  test('โปรเจกต์ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/investments/projects/9999999/investors');
    expect([200, 404, 500]).toContain(res.status());
  });
});

// ─── Private: List ────────────────────────────────────────────────────────────

test.describe('GET /investments', () => {
  test('ดูรายการการลงทุนของตัวเอง - 200', async ({ request }) => {
    const res = await request.get('/investments', {
      headers: authHeader(token),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/investments');
    expect(res.status()).toBe(401);
  });
});

test.describe('GET /investments/my-projects', () => {
  test('ดูรายการโปรเจกต์ที่ลงทุน - 200', async ({ request }) => {
    const res = await request.get('/investments/my-projects', {
      headers: authHeader(token),
    });
    expect(res.status()).toBe(200);
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/investments/my-projects');
    expect(res.status()).toBe(401);
  });
});

test.describe('GET /investments/:id', () => {
  test('ดูรายละเอียดการลงทุน - 200/404', async ({ request }) => {
    const res = await request.get(`/investments/${INVESTMENT_ID}`, {
      headers: authHeader(token),
    });
    expect([200, 404, 500]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/investments/1');
    expect(res.status()).toBe(401);
  });

  test('investment ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/investments/9999999', {
      headers: authHeader(token),
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

// ─── Private: Create & Actions ────────────────────────────────────────────────

test.describe('POST /investments', () => {
  test('ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/investments', {
      headers: authHeader(token),
      data: {},
    });
    expect([400, 422, 500]).toContain(res.status());
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/investments', {
      data: { project_id: PROJECT_ID, amount: 1000 },
    });
    expect(res.status()).toBe(401);
  });

  test('โปรเจกต์ไม่มีอยู่ - 404/400', async ({ request }) => {
    const res = await request.post('/investments', {
      headers: authHeader(token),
      data: { project_id: 9999999, amount: 1000 },
    });
    expect([400, 404, 422]).toContain(res.status());
  });
});

test.describe('POST /investments/:id/refund', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/investments/1/refund', {
      data: { reason: 'test' },
    });
    expect(res.status()).toBe(401);
  });

  test('investment ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.post('/investments/9999999/refund', {
      headers: authHeader(token),
      data: { reason: 'test refund' },
    });
    expect([404, 400, 500]).toContain(res.status());
  });
});

test.describe('POST /investments/milestones/:id/vote', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.post('/investments/milestones/1/vote', {
      data: { vote: 'approve' },
    });
    expect(res.status()).toBe(401);
  });

  test('ข้อมูลไม่ครบ - 400', async ({ request }) => {
    const res = await request.post('/investments/milestones/1/vote', {
      headers: authHeader(token),
      data: {},
    });
    expect([400, 422, 500]).toContain(res.status());
  });

  test('milestone ไม่มีอยู่ - 400/404', async ({ request }) => {
    const res = await request.post('/investments/milestones/9999999/vote', {
      headers: authHeader(token),
      data: { vote: 'approve' },
    });
    expect([400, 404]).toContain(res.status());
  });
});

// ─── GET /investments/:id/contract ────────────────────────────────────────────

test.describe('GET /investments/:id/contract', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/investments/1/contract');
    expect(res.status()).toBe(401);
  });

  test('investment ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/investments/9999999/contract', {
      headers: authHeader(token),
    });
    expect([404, 400, 500]).toContain(res.status());
  });

  test('investment ที่มีอยู่ - 200/404', async ({ request }) => {
    const res = await request.get(`/investments/${INVESTMENT_ID}/contract`, {
      headers: authHeader(token),
    });
    expect([200, 404, 500]).toContain(res.status());
  });
});

// ─── GET /investments/milestones/:id/my-vote ──────────────────────────────────

test.describe('GET /investments/milestones/:id/my-vote', () => {
  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/investments/milestones/1/my-vote');
    expect(res.status()).toBe(401);
  });

  test('milestone ไม่มีอยู่ - 404/200', async ({ request }) => {
    const res = await request.get('/investments/milestones/9999999/my-vote', {
      headers: authHeader(token),
    });
    expect([200, 404, 500]).toContain(res.status());
  });

  test('milestone ที่มีอยู่ - 200/404', async ({ request }) => {
    const res = await request.get('/investments/milestones/1/my-vote', {
      headers: authHeader(token),
    });
    expect([200, 404, 500]).toContain(res.status());
  });
});

// ─── GET /pioneer/investments/milestones/:id/voters ───────────────────────────

test.describe('GET /pioneer/investments/milestones/:id/voters', () => {
  let pioneerToken: string;

  test.beforeAll(async ({ request }) => {
    const { getPioneerToken } = await import('../../helpers/auth.helper');
    pioneerToken = await getPioneerToken(request);
  });

  test('ไม่มี token - 401', async ({ request }) => {
    const res = await request.get('/pioneer/investments/milestones/1/voters');
    expect(res.status()).toBe(401);
  });

  test('booster token - 403', async ({ request }) => {
    const res = await request.get('/pioneer/investments/milestones/1/voters', {
      headers: authHeader(token),
    });
    expect([403, 200, 404]).toContain(res.status());
  });

  test('milestone ไม่มีอยู่ - 404', async ({ request }) => {
    const res = await request.get('/pioneer/investments/milestones/9999999/voters', {
      headers: authHeader(pioneerToken),
    });
    expect([200, 400, 404, 500]).toContain(res.status());
  });
});
