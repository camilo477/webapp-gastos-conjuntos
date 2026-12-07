export interface WebOptions {
  projectId: string;
  authDomain: string;
  appId: string;
  apiKey: string;
}

// The first Hosting site is bound to its project's canonical HTTPS origin.
// Pick only the four public SDK fields used by Auth and Firestore.
export function pilotOptions(value: unknown, origin: string): WebOptions | null {
  if (!value || typeof value !== 'object') return null;
  const { projectId, authDomain, appId, apiKey } = value as Record<string, unknown>;
  if (typeof projectId !== 'string' || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) ||
      projectId.startsWith('demo-') || origin !== `https://${projectId}.web.app` ||
      authDomain !== `${projectId}.firebaseapp.com` || typeof appId !== 'string' ||
      !/^1:[0-9]+:web:[0-9a-f]+$/.test(appId) || typeof apiKey !== 'string' ||
      !/^AIza[A-Za-z0-9_-]{35}$/.test(apiKey)) return null;
  return { projectId, authDomain, appId, apiKey };
}
