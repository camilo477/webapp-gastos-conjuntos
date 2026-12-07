import { test,expect } from '@playwright/test';
import { owner,create,invite,confirmed,serverOperations } from '../offline-e2e/helpers';
import { syntheticImage,pick,begin,localImages,remoteImages } from './helpers';
import { installCommitFault,commitFaultState,clearCommitFault } from '../offline-e2e/commitFaults';

test('an offline photo survives reload; two clients see the confirmed WebP without changing financial balances',async ({ page,request,context,browser },info) => {
  await owner(page,request); const base = await create(page),peer = await invite(page,browser,base);
  try {
    const file = await syntheticImage(page,{ width: 1800,height: 1200,noise: true }); await context.setOffline(true); await begin(page); await pick(page,file); await page.getByRole('button',{ name: 'Guardar gasto',exact: true }).click(); await expect(page.getByTestId('trip-total')).toHaveText('COP $20.000');
    const images = await localImages(page); expect(images).toHaveLength(1); const image = images[0]!; expect(image.attachment.byteLength).toBeLessThanOrEqual(40960); expect(Math.max(image.attachment.width,image.attachment.height)).toBeLessThanOrEqual(640); expect(Buffer.from(image.attachment.bytes).toString('ascii',8,12)).toBe('WEBP'); expect((await remoteImages(request,base))).toHaveLength(0);
    await info.attach('compression.json',{ body: Buffer.from(JSON.stringify({ inputBytes: file.buffer.length,outputBytes: image.attachment.byteLength,width: image.attachment.width,height: image.attachment.height })),contentType: 'application/json' });
    await page.reload(); await expect(page.getByTestId('trip-total')).toHaveText('COP $20.000'); await page.getByRole('link',{ name: /Gasto con foto/ }).click(); await page.locator('.detail-image').scrollIntoViewIfNeeded(); await expect(page.getByRole('img',{ name: 'Miniatura del gasto',exact: true })).toBeVisible(); await expect(page.getByText('Imagen guardada localmente · pendiente',{ exact: true })).toBeVisible();
    await context.setOffline(false); await confirmed(page); await expect(page.getByText('Imagen confirmada por el servidor',{ exact: true })).toBeVisible({ timeout: 60000 }); await expect(peer.guest.getByTestId('trip-total')).toHaveText('COP $20.000'); await peer.guest.evaluate(() => Object.defineProperty(navigator,'onLine',{ configurable: true,get: () => false })); await peer.guest.getByRole('link',{ name: /Gasto con foto/ }).click(); await peer.guest.locator('.detail-image').scrollIntoViewIfNeeded(); await expect(peer.guest.getByRole('img',{ name: 'Miniatura del gasto',exact: true })).toBeVisible({ timeout: 60000 });
    expect((await remoteImages(request,base))).toHaveLength(1); expect((await serverOperations(request,base))).toHaveLength(2); await peer.guest.goto(`${base}/balance`); await expect(peer.guest.getByRole('region',{ name: 'Transferencias sugeridas' })).toContainText('COP $10.000');
  } finally { await peer.context.close(); }
});

test('an attachment upload rejection preserves money and retries only the same thumbnail',async ({ page,request,context }) => {
  await owner(page,request); const base = await create(page);
  await installCommitFault(context,'reject','image',false);
  await begin(page,'Foto rechazada'); await pick(page,await syntheticImage(page)); await page.getByRole('button',{ name: 'Guardar gasto',exact: true }).click(); await expect(page).toHaveURL(base); await confirmed(page); await page.getByRole('link',{ name: /Foto rechazada/ }).click(); await expect(page.getByRole('heading',{ name: 'Foto rechazada',exact: true })).toBeVisible(); await page.locator('.detail-image').scrollIntoViewIfNeeded(); await expect(page.getByText('Imagen rechazada · gasto conservado',{ exact: true })).toBeVisible({ timeout: 60000 }); const id = (await localImages(page))[0]!.attachmentId; expect((await serverOperations(request,base))).toHaveLength(2); expect((await commitFaultState(page)).financialWrites).toBe(1);
  await clearCommitFault(context); await page.getByRole('button',{ name: 'Reintentar imagen',exact: true }).click(); await expect(page.getByText('Imagen confirmada por el servidor',{ exact: true })).toBeVisible({ timeout: 60000 }); expect((await localImages(page))[0]!.attachmentId).toBe(id); expect((await remoteImages(request,base))).toHaveLength(1); expect((await serverOperations(request,base))).toHaveLength(2); await page.goto(base); await expect(page.getByTestId('trip-total')).toHaveText('COP $20.000');
});

for (const storageFailure of ['QuotaExceededError','UnknownError']) test(`thumbnail IndexedDB ${storageFailure} cannot abort or duplicate a durable financial operation`,async ({ page,request }) => {
  await owner(page,request); const base = await create(page); await begin(page,'Dinero protegido'); await pick(page,await syntheticImage(page));
  await page.evaluate(storageFailure => { const add = IDBObjectStore.prototype.add; IDBObjectStore.prototype.add = function(...args: Parameters<typeof add>) { if (this.name === 'attachments') throw new DOMException('Synthetic fault',storageFailure); return add.apply(this,args); }; },storageFailure);
  await page.getByRole('button',{ name: 'Guardar gasto',exact: true }).click(); await expect(page.getByText('Gasto guardado; imagen pendiente de recuperar',{ exact: true })).toBeVisible(); await expect(page.getByLabel('Concepto',{ exact: true })).toHaveValue('Dinero protegido'); await page.getByText('Copiar miniatura preparada',{ exact: true }).click(); const recoverable = await page.getByLabel('Miniatura recuperable',{ exact: true }).inputValue(); expect(Buffer.from(recoverable.split(',')[1]!,'base64').toString('ascii',8,12)).toBe('WEBP'); await page.getByRole('button',{ name: 'Reintentar imagen',exact: true }).click(); await expect(page.getByText('Gasto guardado; imagen pendiente de recuperar',{ exact: true })).toBeVisible(); await page.getByRole('button',{ name: 'Continuar sin miniatura',exact: true }).click(); await confirmed(page); await expect(page.getByTestId('trip-total')).toHaveText('COP $20.000'); expect((await serverOperations(request,base))).toHaveLength(2); expect((await remoteImages(request,base))).toHaveLength(0);
});

for (const kind of ['heic','corrupt','oversized','tiny','panorama','hugePixels']) test(`invalid ${kind} images leave the expense usable without a photo`,async ({ page,request }) => {
  await owner(page,request); const base = await create(page); await begin(page,'Sin foto válida'); await page.getByRole('button',{ name: 'Elegir imagen',exact: true }).click();
  const file = kind === 'panorama' ? await syntheticImage(page,{ width: 4000,height: 24 }) : kind === 'tiny' ? await syntheticImage(page,{ width: 1,height: 1 }) : { name: `${kind}.${kind === 'heic' ? 'heic' : 'png'}`,mimeType: kind === 'heic' ? 'image/heic' : 'image/png',buffer: kind === 'oversized' ? Buffer.alloc(20 * 1024 * 1024 + 1) : Buffer.from(kind === 'heic' ? 'ftypheicSynthetic' : 'not a photograph') };
  if (kind === 'hugePixels') { file.buffer = Buffer.alloc(24); file.buffer.set([137,80,78,71,13,10,26,10]); file.buffer.writeUInt32BE(20000,16); file.buffer.writeUInt32BE(20000,20); }
  await page.getByLabel('Elegir de galería',{ exact: true }).setInputFiles(file); await expect(page.getByRole('alert')).toBeVisible(); await page.getByRole('button',{ name: 'Cancelar selección',exact: true }).click(); await page.getByRole('button',{ name: 'Guardar gasto',exact: true }).click(); await confirmed(page); await expect(page.getByTestId('trip-total')).toHaveText('COP $20.000'); expect((await remoteImages(request,base))).toHaveLength(0);
});

test('JPEG orientation is applied and EXIF metadata is absent from the persisted WebP',async ({ page,request }) => {
  await owner(page,request); const base = await create(page); await begin(page,'Orientación'); const input = await syntheticImage(page,{ width: 200,height: 100,type: 'image/jpeg',orientation: 6 }); await pick(page,input); await page.getByRole('button',{ name: 'Guardar gasto',exact: true }).click(); await expect(page).toHaveURL(base); const rows = await localImages(page); expect(rows).toHaveLength(1); expect(rows[0]!.attachment.width).toBe(100); expect(rows[0]!.attachment.height).toBe(200); expect(Buffer.from(rows[0]!.attachment.bytes).includes(Buffer.from('Exif'))).toBe(false); expect(Buffer.from(rows[0]!.attachment.bytes).includes(Buffer.from('SYNTHETIC-GPS'))).toBe(false);
});

for (const [delivery,title] of [
  ['confirmed','a delayed local thumbnail reserves its space before decoding and cannot move the following controls'],
  ['rejected','showing and clearing the image retry action keeps the following controls in place'],
] as const) test(title,async ({ page,request,context }) => {
  await owner(page,request); const base = await create(page);
  if (delivery === 'rejected') {
    await page.setViewportSize({ width: 390,height: 844 });
    await installCommitFault(context,'reject','image',false);
  }
  await begin(page,'Imagen sin salto'); await pick(page,await syntheticImage(page));
  await page.getByRole('button',{ name: 'Guardar gasto',exact: true }).click(); await expect(page).toHaveURL(base); await confirmed(page);
  const detail = await page.getByRole('link',{ name: /Imagen sin salto/ }).getAttribute('href');
  await expect.poll(async () => (await localImages(page))[0]?.state,{ timeout: 60000 }).toBe(delivery);
  await context.addInitScript(() => {
    const scope = window as Window & { imageReads?: (() => void)[];releaseImages?: () => void };
    let hold = true; scope.imageReads = []; scope.releaseImages = () => { hold = false; for (const resume of scope.imageReads!) resume(); scope.imageReads = []; };
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function(...args: Parameters<typeof get>) {
      const result = get.apply(this,args);
      if (this.name === 'attachments' && this.transaction.mode === 'readonly') Object.defineProperty(result,'onsuccess',{ configurable: true,set(handler: IDBRequest['onsuccess']) {
        result.addEventListener('success',event => { const resume = () => handler?.call(result,event); if (hold) scope.imageReads!.push(resume); else resume(); });
      } });
      return result;
    };
  });
  await page.goto(detail!); await page.locator('.detail-image').scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => (window as Window & { imageReads?: unknown[] }).imageReads?.length ?? 0)).toBeGreaterThan(0);
  const edit = page.getByRole('link',{ name: 'Editar gasto',exact: true });
  const editTop = () => edit.evaluate(link => link.getBoundingClientRect().top + window.scrollY);
  const before = await editTop();
  const retry = page.getByRole('button',{ name: 'Reintentar imagen',exact: true });
  await expect(retry).toBeHidden();
  await expect(page.getByRole('img',{ name: 'Miniatura del gasto',exact: true })).toHaveCount(0);
  await page.evaluate(() => (window as Window & { releaseImages?: () => void }).releaseImages!());
  await expect(page.getByRole('img',{ name: 'Miniatura del gasto',exact: true })).toBeVisible();
  expect(Math.abs(await editTop() - before)).toBeLessThan(1);
  if (delivery === 'rejected') {
    await expect(retry).toBeEnabled();
    await clearCommitFault(context);
    await retry.click();
    await expect(page.getByText('Imagen confirmada por el servidor',{ exact: true })).toBeVisible();
    await expect(retry).toBeHidden();
    expect(Math.abs(await editTop() - before)).toBeLessThan(1);
    expect(await remoteImages(request,base)).toHaveLength(1);
  }
  await expect(page.getByRole('heading',{ name: 'Imagen sin salto',exact: true })).toBeVisible();
});
