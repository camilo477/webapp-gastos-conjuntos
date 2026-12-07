import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';

// Provision the same server-owned permission an administrator grants in Console.
export async function approveVerifiedOrganizer(request: APIRequestContext, verification: APIResponse) {
  expect(verification.ok()).toBe(true);
  const { localId } = await verification.json();
  expect(localId).toMatch(/^[A-Za-z0-9_-]+$/);
  const document = `http://127.0.0.1:8180/v1/projects/demo-gastos-compartidos/databases/(default)/documents/pilotOrganizers/${localId}`;
  const result = await request.patch(document, { headers: { Authorization: 'Bearer owner' }, data: { fields: { enabled: { booleanValue: true } } } });
  expect(result.ok()).toBe(true);
}
