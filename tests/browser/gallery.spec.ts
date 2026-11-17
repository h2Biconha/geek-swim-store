import { test, expect } from "@playwright/test";

test("galeria de fotos, clique para ampliar, cursor e gestos", async ({ page }, testInfo) => {
  const catalog = await (await page.request.get('/api/catalog')).json();
  const product = catalog.products.find((item: { id: string }) => item.id === 'gs-001');
  await page.goto(`/produto/${product.slug}`);
  const thumbnails = page.locator('.gallery-thumbnails > button');
  await expect(thumbnails).toHaveCount(6);
  await expect(page.locator('.gallery-thumbnails')).toHaveText('');
  await expect(thumbnails.first().locator('img')).toHaveAttribute('sizes', '96px');
  const main = page.locator('.gallery-main');
  await expect(main).toBeVisible();
  await expect.poll(async () => {
    const box = await main.boundingBox();
    return box ? box.height / box.width : 0;
  }).toBeCloseTo(1.25, 1);
  await thumbnails.nth(1).click();
  await expect(thumbnails.nth(1)).toHaveAttribute('aria-pressed', 'true');
  let releaseOriginal!: () => void;
  const originalGate = new Promise<void>(resolve => { releaseOriginal = resolve; });
  const originalPattern = '**' + product.gallery[1].imageUrl;
  await page.route(originalPattern, async route => { await originalGate; await route.continue(); });
  await main.click();
  const dialog = page.getByRole('dialog', { name: 'Fotos do produto' });
  await expect(dialog).toBeVisible();
  const viewer = dialog.locator('.product-zoom-viewport');
  const output = dialog.getByLabel('Nível de zoom');
  const image = viewer.locator('.product-zoom-image');
  await expect(output).toHaveText('100%');
  try {
    await expect(viewer).toHaveAttribute('aria-busy', 'true');
    await expect(viewer.locator('.product-zoom-preview')).toBeVisible();
  } finally { releaseOriginal(); }
  await expect.poll(() => viewer.locator('img').evaluate(img => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(viewer).toHaveAttribute('aria-busy', 'false');
  await expect(viewer.locator('.product-zoom-preview')).toHaveCount(0);
  await page.unroute(originalPattern);
  const bounds = (await viewer.boundingBox())!;
  expect(bounds.height).toBeGreaterThan(page.viewportSize()!.height * .95);
  const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
  await page.screenshot({ path: testInfo.outputPath('galeria-tela-inteira.png'), animations: 'disabled' });
  // One click magnifies exactly where the customer points.
  await viewer.click({ position: { x: bounds.width / 2, y: bounds.height / 2 } });
  await expect(output).toHaveText('200%');
  await page.mouse.move(x, y - 90);
  if (testInfo.project.name === 'chromium') {
    expect(await image.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42)).toBeGreaterThan(0);
    await page.mouse.move(x, y + 90);
    expect(await image.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42)).toBeLessThan(0);
  }
  // Drag remains available and must not accidentally toggle the zoom on release.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 60, { steps: 6 });
  await page.mouse.up();
  await expect(output).toHaveText('200%');
  await page.screenshot({ path: testInfo.outputPath('galeria-ampliada.png'), animations: 'disabled' });
  await dialog.getByRole('button', { name: 'Ver imagem inteira', exact: true }).click();
  await expect(output).toHaveText('100%');
  if (testInfo.project.name === 'chromium') {
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -220);
    await expect.poll(async () => parseInt((await output.textContent()) || '0')).toBeGreaterThan(100);
    await dialog.getByRole('button', { name: 'Ver imagem inteira', exact: true }).click();
  } else {
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    await expect(output).toHaveText('200%');
    await dialog.getByRole('button', { name: 'Ver imagem inteira', exact: true }).click();
    const cdp = await page.context().newCDPSession(page);
    const point = (px: number, id: number) => ({ x: px, y, id });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(x - 25, 1), point(x + 25, 2)] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(x - 65, 1), point(x + 65, 2)] });
    await expect.poll(async () => parseInt((await output.textContent()) || '0')).toBeGreaterThan(200);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await dialog.getByRole('button', { name: 'Ver imagem inteira', exact: true }).click();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(x + 60, 3)] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(x - 60, 3)] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(dialog.locator('.zoom-photo-count')).toHaveText('3 / 6');
  }
  await dialog.getByRole('button', { name: 'Foto 6', exact: true }).click();
  await expect(dialog.locator('.zoom-photo-count')).toHaveText('6 / 6');
  await dialog.getByRole('button', { name: 'Próxima foto', exact: true }).click();
  await expect(dialog.locator('.zoom-photo-count')).toHaveText('1 / 6');
  await expect(output).toHaveText('100%');
  await viewer.focus();
  await page.keyboard.press('Enter');
  await expect(output).toHaveText('200%');
  await page.keyboard.press('Home');
  await expect(output).toHaveText('100%');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(main).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
