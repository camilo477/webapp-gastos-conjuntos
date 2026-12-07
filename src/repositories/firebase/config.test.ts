import { describe, expect, it } from 'vitest';
import { readFirebaseConfiguration, readPilotConfiguration } from './config';

const emulator = {
  VITE_FIREBASE_MODE: 'emulators', VITE_FIREBASE_PROJECT_ID: 'demo-gastos-compartidos',
  VITE_FIREBASE_API_KEY: 'demo-not-real', VITE_FIREBASE_APP_ID: 'demo-not-real',
  VITE_FIREBASE_AUTH_DOMAIN: 'demo-gastos-compartidos.firebaseapp.com',
  VITE_FIREBASE_EMULATOR_HOST: '127.0.0.1', VITE_FIREBASE_AUTH_EMULATOR_PORT: '9199',
  VITE_FIREBASE_FIRESTORE_EMULATOR_PORT: '8180',
};

describe('Firebase environment boundary', () => {
  it('keeps a missing configuration in demo mode', () => {
    expect(readFirebaseConfiguration({}, false).status).toBe('demo');
  });
  it('accepts only explicit local demo-project emulator settings', () => {
    expect(readFirebaseConfiguration(emulator, true)).toMatchObject({ status: 'emulators', host: '127.0.0.1', authPort: 9199, firestorePort: 8180 });
  });
  it('keeps a conventional production build disconnected', () => {
    expect(readFirebaseConfiguration(emulator, false).status).toBe('invalid');
  });
  it('permits the explicit local PWA build for offline emulator testing', () => {
    expect(readFirebaseConfiguration({ ...emulator,MODE: 'emulator-pwa' },false).status).toBe('emulators');
  });
  it.each([{ VITE_FIREBASE_PROJECT_ID: 'real-project' },{ VITE_FIREBASE_EMULATOR_HOST: 'remote.example.invalid' },{ VITE_FIREBASE_MODE: 'production' }])('the PWA build still blocks production or remote endpoints: %j',patch => {
    expect(readFirebaseConfiguration({ ...emulator,...patch,MODE: 'emulator-pwa' },false).status).toBe('invalid');
  });
  it.each([
    { VITE_FIREBASE_MODE: 'production' }, { VITE_FIREBASE_PROJECT_ID: 'real-project' },
    { VITE_FIREBASE_EMULATOR_HOST: 'remote.example.invalid' }, { VITE_FIREBASE_EMULATOR_HOST: '127.0.0.1.example.invalid' },
    { VITE_FIREBASE_AUTH_EMULATOR_PORT: '0' }, { VITE_FIREBASE_AUTH_EMULATOR_PORT: '65536' },
    { VITE_FIREBASE_AUTH_EMULATOR_PORT: '9199x' }, { VITE_FIREBASE_AUTH_EMULATOR_PORT: '8180' },
    { VITE_FIREBASE_API_KEY: '' }, { VITE_FIREBASE_APP_ID: '' }, { VITE_FIREBASE_AUTH_DOMAIN: '' },
  ])('blocks incomplete or unsafe settings: %j', patch => {
    expect(readFirebaseConfiguration({ ...emulator, ...patch }, true).status).toBe('invalid');
  });
});

describe('private Hosting boundary', () => {
  // Test values are assembled at runtime and never enter the application build.
  const projectId = 'fixture-only';
  const origin = `https://${projectId}.web.app`;
  const options = { projectId, authDomain: `${projectId}.firebaseapp.com`, appId: '1:123:web:abcd', apiKey: 'AIza' + '0'.repeat(35) };

  it('uses the same validated project for the SDK and the authenticated commit', () => {
    expect(readPilotConfiguration({ ...options, storageBucket: 'ignored' }, origin)).toEqual({
      status: 'pilot', options,
      commitUrl: `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:commit`,
    });
  });
  it.each(['http://fixture-only.web.app', 'https://fixture-only.firebaseapp.com', 'https://fixture-only.web.app.example.invalid',
    'https://fixture-only--preview.web.app', 'http://localhost:4173', 'https://different.web.app'])('stays disconnected on %s', other => {
    expect(readPilotConfiguration(options, other).status).toBe('invalid');
  });
  it.each([null, {}, { ...options, projectId: 'demo-fixture' }, { ...options, authDomain: 'other.firebaseapp.com' },
    { ...options, apiKey: 'missing' }, { ...options, appId: 'demo' }])('refuses missing or inconsistent SDK settings', value => {
    expect(readPilotConfiguration(value, origin).status).toBe('invalid');
  });
});
