import { APIRequestContext } from '@playwright/test';

export async function loginAs(
  request: APIRequestContext,
  email: string,
  password: string,
): Promise<string> {
  const res = await request.post('/signin', {
    data: { email, password },
  });
  const body = await res.json();
  return body.token as string;
}

export function authHeader(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export async function getAdminToken(request: APIRequestContext): Promise<string> {
  return loginAs(request, process.env.ADMIN_EMAIL!, process.env.ADMIN_PASSWORD!);
}

export async function getPioneerToken(request: APIRequestContext): Promise<string> {
  return loginAs(request, process.env.PIONEER_EMAIL!, process.env.PIONEER_PASSWORD!);
}

export async function getBoosterToken(request: APIRequestContext): Promise<string> {
  return loginAs(request, process.env.BOOSTER_EMAIL!, process.env.BOOSTER_PASSWORD!);
}
