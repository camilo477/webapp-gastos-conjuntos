import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore, memoryLocalCache } from 'firebase/firestore';
import type { FirebaseConfiguration } from './config';

type ConnectedConfiguration = Extract<FirebaseConfiguration, { status: 'emulators' | 'pilot' }>;

function createClient(configuration: ConnectedConfiguration) {
  const app = initializeApp(configuration.options, configuration.status === 'pilot' ? 'gastos-pilot' : 'gastos-emulators');
  // Configure emulator endpoints before exposing services to any caller.
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const local = import.meta.env.MODE !== 'private-release' && configuration.status === 'emulators';
  // Keep the financial outbox as the single durable queue in both environments.
  const firestore = initializeFirestore(app, {
    localCache: memoryLocalCache(),
    ...(local && { experimentalForceLongPolling: true }),
  });
  if (local) {
    connectAuthEmulator(auth, `http://${configuration.host}:${configuration.authPort}`, { disableWarnings: true });
    connectFirestoreEmulator(firestore, configuration.host, configuration.firestorePort);
  }
  return { app, auth, firestore, configuration };
}

let client: ReturnType<typeof createClient> | undefined;

export function getFirebaseClient(configuration: FirebaseConfiguration) {
  if (configuration.status !== 'emulators' && configuration.status !== 'pilot') return null;
  const pilotBuild = import.meta.env.MODE === 'private-release' && import.meta.env.PROD;
  if ((configuration.status === 'pilot') !== pilotBuild) return null;
  client ??= createClient(configuration);
  return client;
}

export type FirebaseClient = NonNullable<ReturnType<typeof getFirebaseClient>>;
