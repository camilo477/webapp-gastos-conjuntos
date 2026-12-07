import { test,expect } from '@playwright/test';
import { installStockFixture } from './stockFixture';
import { owner,create,confirmed,serverOperations } from '../offline-e2e/helpers';
import { begin,localImages,syntheticImage,remoteImages } from './helpers';
const stockId = '8a3d9afc-1111-4111-8111-111111111111';
const stock = () => ({ id: stockId,title: 'Café sintético CC BY',source: 'synthetic-fixture',creator: 'Synthetic author',creator_url: 'https://commons.wikimedia.org/wiki/User:Synthetic',foreign_landing_url: 'https://commons.wikimedia.org/wiki/Synthetic',url: 'https://upload.wikimedia.org/synthetic.jpg',thumbnail: `https://api.openverse.org/v1/images/${stockId}/thumb/?compressed=true`,license: 'by',license_version: '4.0',license_url: 'https://creativecommons.org/licenses/by/4.0/',mature: false });

test('a simulated camera captures without audio and releases every track after selection',async ({ page,request,context }) => {
  await owner(page,request); const base = await create(page); await begin(page,'Cámara simulada');
  const installCamera = () => {
    const scope = window as Window & { cameraFixtureInstalled?: boolean }; if (scope.cameraFixtureInstalled || !navigator.mediaDevices) return; scope.cameraFixtureInstalled = true;
    const streams: MediaStream[] = []; let audio = false,calls = 0;
    Object.defineProperty(Object.getPrototypeOf(navigator.mediaDevices),'getUserMedia',{ configurable: true,value: async (constraints: MediaStreamConstraints) => {
      audio = audio || constraints.audio !== false; Object.assign(window,{ __cameraFixtureCalls: ++calls });
      try {
        // A replacement camera owns a fresh source. Reusing one canvas can make
        // WebKit's capture source stop when the preceding track is stopped.
        const canvas = document.createElement('canvas'); canvas.width = 400; canvas.height = 240;
        canvas.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;pointer-events:none'; canvas.setAttribute('aria-hidden','true');
        (document.querySelector('dialog[open]') ?? document.body).append(canvas);
        const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#146347'; ctx.fillRect(0,0,400,240);
        const stream = canvas.captureStream(10),track = stream.getVideoTracks()[0]! as MediaStreamTrack & { requestFrame?: () => void };
        let frame = 0;
        const timer = setInterval(() => {
          if (track.readyState !== 'live') { clearInterval(timer); canvas.remove(); return; }
          ctx.fillStyle = ++frame % 2 ? '#146347' : '#135946'; ctx.fillRect(0,0,400,240); track.requestFrame?.();
        },50);
        streams.push(stream); Object.assign(window,{ __cameraStreams: streams,__requestedAudio: audio }); return stream;
      } catch (reason) { Object.assign(window,{ __cameraFixtureError: reason instanceof Error ? `${reason.name}: ${reason.message}` : 'Unknown camera fixture error' }); throw reason; }
    } });
  };
  await context.addInitScript(installCamera); await page.evaluate(installCamera);
  await page.getByRole('button',{ name: 'Elegir imagen',exact: true }).click();
  const openCamera = page.getByRole('button',{ name: 'Tomar foto',exact: true });
  const capture = page.getByRole('button',{ name: 'Tomar fotografía',exact: true });
  const preview = page.getByRole('img',{ name: 'Vista previa de la miniatura',exact: true });
  await openCamera.click(); await expect(capture).toBeEnabled();
  await page.getByRole('button',{ name: 'Cambiar cámara',exact: true }).click();
  await capture.click(); await expect(preview).toBeVisible();
  // Retake the photo before accepting it. Only the selected capture belongs to the expense.
  await openCamera.click(); await expect(preview).toBeHidden();
  await capture.click(); await expect(preview).toBeVisible();
  await page.getByRole('button',{ name: 'Usar esta imagen',exact: true }).click();
  const tracks = await page.evaluate(() => {
    const scope = window as typeof window & { __cameraStreams: MediaStream[];__requestedAudio: boolean };
    return { tracks: scope.__cameraStreams.flatMap(stream => stream.getTracks().map(track => track.readyState)),audio: scope.__requestedAudio };
  });
  expect(tracks).toEqual({ tracks: ['ended','ended','ended'],audio: false });
  await page.getByRole('button',{ name: 'Guardar gasto',exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${base}$`)); await confirmed(page);
  await expect(page.getByTestId('trip-total')).toHaveText('COP $20.000');
  expect(await localImages(page)).toHaveLength(1);
});

test('denied camera access and cancellation permit a valid expense with a local icon',async ({ page,request }) => {
  await owner(page,request); const base = await create(page); await begin(page,'Permiso denegado'); await page.evaluate(() => { Object.defineProperty(navigator.mediaDevices,'getUserMedia',{ configurable: true,value: async () => { throw new DOMException('Denied','NotAllowedError'); } }); });
  await page.getByRole('button',{ name: 'Elegir imagen',exact: true }).click(); await page.getByRole('button',{ name: 'Tomar foto',exact: true }).click(); await expect(page.getByRole('alert')).toContainText('permiso'); await page.getByRole('button',{ name: 'Cancelar cámara',exact: true }).click(); await page.getByRole('button',{ name: 'Transporte',exact: true }).click(); await page.getByRole('button',{ name: 'Guardar gasto',exact: true }).click(); await confirmed(page); await expect(page.getByTestId('trip-total')).toHaveText('COP $20.000'); expect((await remoteImages(request,base))).toHaveLength(0);
});

test('Openverse search is explicit, persists verified attribution and a compressed thumbnail for offline use',async ({ page,request,context }) => {
  await owner(page,request); const base = await create(page),file = await syntheticImage(page);
  await begin(page,'Imagen de stock'); const fixture = await installStockFixture(page,{ results: [stock(),{ ...stock(),id: 'bad',creator: '' }],image: [...file.buffer] }); expect(await fixture.searches()).toBe(0); await page.getByRole('button',{ name: 'Elegir imagen',exact: true }).click(); expect(await fixture.searches()).toBe(0); await page.getByRole('button',{ name: 'Buscar imagen',exact: true }).click(); await page.getByLabel('Buscar imágenes',{ exact: true }).fill('café'); await page.getByRole('button',{ name: 'Buscar en Openverse',exact: true }).click(); await expect(page.getByRole('button',{ name: /Café sintético CC BY/ })).toHaveCount(1); expect(await fixture.searches()).toBe(1); await page.getByRole('button',{ name: /Café sintético CC BY/ }).click(); await expect(page.getByRole('img',{ name: 'Vista previa de la miniatura',exact: true })).toBeVisible(); await page.getByRole('button',{ name: 'Usar esta imagen',exact: true }).click(); await page.getByRole('button',{ name: 'Guardar gasto',exact: true }).click(); await expect(page).toHaveURL(base); await expect.poll(async () => (await serverOperations(request,base)).length,{ timeout: 60000 }).toBe(2); await confirmed(page); await page.getByRole('link',{ name: /Imagen de stock/ }).click(); await page.locator('.detail-image').scrollIntoViewIfNeeded(); await expect(page.getByText('Imagen confirmada por el servidor',{ exact: true })).toBeVisible({ timeout: 60000 }); await page.getByText('Atribución de la imagen',{ exact: true }).click(); await expect(page.getByRole('link',{ name: 'Synthetic author',exact: true })).toHaveAttribute('href',stock().creator_url); await expect(page.getByRole('link',{ name: 'BY 4.0',exact: true })).toHaveAttribute('href',stock().license_url);
  await context.setOffline(true); await page.reload(); await page.locator('.detail-image').scrollIntoViewIfNeeded(); await expect(page.getByRole('img',{ name: 'Miniatura del gasto',exact: true })).toBeVisible(); await page.getByText('Atribución de la imagen',{ exact: true }).click(); await expect(page.getByText(/Miniatura modificada: reducida y recodificada\./)).toBeVisible(); expect((await serverOperations(request,base))).toHaveLength(2);
});

for (const failure of [403,429,'timeout','cors'] as const) test(`Openverse ${failure} errors preserve the expense and offer a free fallback`,async ({ page,request }) => {
  await owner(page,request); await create(page); await begin(page,'Fallback gratuito');
  await installStockFixture(page,{ results: [],image: [],failure });
  await page.getByRole('button',{ name: 'Elegir imagen',exact: true }).click(); await page.getByRole('button',{ name: 'Buscar imagen',exact: true }).click(); await page.getByLabel('Buscar imágenes',{ exact: true }).fill('hotel'); await page.getByRole('button',{ name: 'Buscar en Openverse',exact: true }).click(); await expect(page.getByRole('alert')).toBeVisible({ timeout: 20000 }); await page.getByRole('button',{ name: 'Cancelar selección',exact: true }).click(); await page.getByRole('button',{ name: 'Guardar gasto',exact: true }).click(); await confirmed(page); await expect(page.getByTestId('trip-total')).toHaveText('COP $20.000');
});

test('a remote thumbnail CORS failure offers an honest local icon fallback without reusing the unavailable image',async ({ page,request }) => {
  await owner(page,request); const base = await create(page); await begin(page,'Sin descarga remota');
  await installStockFixture(page,{ results: [stock()],image: [],failure: 'thumbnail' });
  await page.getByRole('button',{ name: 'Elegir imagen',exact: true }).click(); await page.getByRole('button',{ name: 'Buscar imagen',exact: true }).click(); await page.getByLabel('Buscar imágenes',{ exact: true }).fill('bus'); await page.getByRole('button',{ name: 'Buscar en Openverse',exact: true }).click(); await page.getByRole('button',{ name: /Café sintético CC BY/ }).click(); await expect(page.getByRole('alert')).toContainText('No se promete disponibilidad offline'); await page.getByRole('button',{ name: 'Continuar con icono local',exact: true }).click(); await page.getByRole('button',{ name: 'Guardar gasto',exact: true }).click(); await confirmed(page); expect((await localImages(page))).toHaveLength(0); expect((await remoteImages(request,base))).toHaveLength(0);
});

test('camera permission completing after the app becomes hidden cannot leave a live stream',async ({ page,request }) => {
  await owner(page,request); await create(page); await begin(page,'Cámara tardía');
  await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    const stream = canvas.captureStream(1);
    Object.assign(window,{ __lateStream: stream });
    Object.defineProperty(Object.getPrototypeOf(navigator.mediaDevices),'getUserMedia',{
      configurable: true,
      value: () => new Promise<MediaStream>(resolve => Object.assign(window,{ __resolveCamera: () => resolve(stream) })),
    });
  });
  await page.getByRole('button',{ name: 'Elegir imagen',exact: true }).click();
  await page.getByRole('button',{ name: 'Tomar foto',exact: true }).click();
  await page.waitForFunction(() => typeof (window as Window & { __resolveCamera?: unknown }).__resolveCamera === 'function');
  await page.evaluate(() => {
    Object.defineProperty(document,'visibilityState',{ configurable: true,value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    (window as Window & typeof globalThis & { __resolveCamera: () => void }).__resolveCamera();
  });
  await expect.poll(() => page.evaluate(() => (window as Window & typeof globalThis & { __lateStream: MediaStream }).__lateStream.getVideoTracks().map(track => track.readyState))).toEqual(['ended']);
  await expect(page.getByRole('button',{ name: 'Tomar fotografía',exact: true })).toBeDisabled();
  await page.getByRole('button',{ name: 'Cancelar cámara',exact: true }).click();
  await page.getByRole('button',{ name: 'Cancelar selección',exact: true }).click();
});

// Keep failures attributable to the native fixture versus application lifecycle.
test.afterEach(async ({ page },info) => {
  if (info.status === info.expectedStatus || !info.title.startsWith('a simulated camera')) return;
  console.log('Synthetic camera flags',await page.evaluate(() => {
    const scope = window as Window & { __cameraFixtureCalls?: number;__cameraFixtureError?: string;__cameraStreams?: MediaStream[] };
    const video = document.querySelector('video');
    return { calls: scope.__cameraFixtureCalls,error: scope.__cameraFixtureError,tracks: scope.__cameraStreams?.flatMap(stream => stream.getTracks().map(track => track.readyState)),visibility: document.visibilityState,readyState: video?.readyState,width: video?.videoWidth,paused: video?.paused };
  }).catch(() => null));
});
