// Run against the private emulator PWA with a graphical Chromium on the PC.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { chromiumChannel } from '../playwright.browsers.ts';

const origin = 'http://127.0.0.1:4191';
const manifestId = origin + '/';
const registration = origin + '/registro';
const profile = await mkdtemp(join(tmpdir(), 'gastos-qa-pwa-'));

try {
  const context = await chromium.launchPersistentContext(profile, {
    channel: chromiumChannel,
    executablePath: process.env.GASTOS_CHROMIUM_EXECUTABLE,
    chromiumSandbox: true,
    headless: false,
    viewport: null,
  });
  try {
    context.setDefaultTimeout(30_000);
    const tab = context.pages()[0] ?? await context.newPage();
    await tab.goto(manifestId);
    await tab.getByText('Firebase Emulator', { exact: false }).first().waitFor();
    await tab.waitForFunction(() => !!navigator.serviceWorker.controller);
    const protocol = await context.newCDPSession(tab);
    const { installabilityErrors } = await protocol.send('Page.getInstallabilityErrors');
    assert.deepEqual(installabilityErrors, []);
    await protocol.send('PWA.install', { manifestId, installUrlOrBundleUrl: manifestId });
    try {
      // Chromium stores the user's window preference separately from the manifest.
      await protocol.send('PWA.changeAppUserSettings', { manifestId, displayMode: 'standalone' });
      const [app] = await Promise.all([
        context.waitForEvent('page'),
        protocol.send('PWA.launch', { manifestId, url: registration }),
      ]);
      await app.waitForURL(registration);
      await app.waitForFunction(() => matchMedia('(display-mode: standalone)').matches && !!navigator.serviceWorker.controller);
      await context.setOffline(true);
      await app.reload({ waitUntil: 'domcontentloaded' });
      await app.getByRole('button', { name: 'Crear cuenta', exact: true }).waitFor();
      assert.equal(await app.evaluate(() => !navigator.onLine && !!navigator.serviceWorker.controller), true);
      await app.screenshot({ path: 'test-results/desktop-pwa/registro-offline.png' });
      console.log('PWA instalada en Chromium de escritorio. Ventana independiente y registro cargado sin red desde el Service Worker.');
    } finally {
      await protocol.send('PWA.uninstall', { manifestId });
    }
  } finally {
    await context.close();
  }
} finally {
  await rm(profile, { recursive: true, force: true });
}
