import { test, expect } from "@playwright/test";

test("galeria limpa, ampliação, movimento e navegação acessível", async ({ page }, testInfo) => {
  const catalog = await (await page.request.get('/api/catalog')).json();
  const product = catalog.products.find((item: { id: string }) => item.id === 'gs-001');
  await page.goto(`/produto/${product.slug}`);
  const thumbnails = page.locator('.gallery-thumbnails > button');
  await expect(thumbnails).toHaveCount(6);
  await expect(page.locator('.gallery-thumbnails')).toHaveText('');
  await expect(page.locator('.product-information dt')).not.toContainText(['Acabamento', 'A assinatura']);
  await thumbnails.nth(1).click();
  await expect(thumbnails.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.gallery-main').click();
  const dialog = page.getByRole('dialog', { name: 'Fotos do produto' });
  await expect(dialog).toBeVisible();
  const viewer = dialog.locator('.product-zoom-viewport');
  const output = dialog.getByLabel('Nível de zoom');
  await expect(output).toHaveText('100%');
  const bounds = await viewer.boundingBox();
  expect(bounds!.height).toBeGreaterThan(page.viewportSize()!.height * .6);
  await page.screenshot({ path: testInfo.outputPath('galeria-tela-inteira.png') });
  await dialog.getByRole('button', { name: 'Aproximar imagem', exact: true }).click();
  await expect(output).toHaveText('150%');
  await expect(viewer).toHaveAttribute('data-zoomed', 'true');
  // Drag from the centre to explore; zoom-in again must retain the explored area.
  const x = bounds!.x + bounds!.width / 2, y = bounds!.y + bounds!.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 65, { steps: 6 });
  await page.mouse.up();
  const transformed = dialog.locator('.product-zoom-image');
  await expect(transformed).not.toHaveCSS('transform', 'matrix(1.5, 0, 0, 1.5, 0, 0)');
  await dialog.getByRole('button', { name: 'Aproximar imagem', exact: true }).click();
  await expect(output).toHaveText('200%');
  expect(await transformed.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42)).toBeGreaterThan(0);
  await page.screenshot({ path: testInfo.outputPath('galeria-ampliada.png') });
  await dialog.getByRole('button', { name: 'Restaurar imagem' }).click();
  await expect(output).toHaveText('100%');
  if (testInfo.project.name === 'chromium') {
    await viewer.dblclick();
    await expect(output).toHaveText('250%');
    await viewer.dblclick();
    await expect(output).toHaveText('100%');
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -220);
    await expect.poll(async () => parseInt((await output.textContent()) || '0')).toBeGreaterThan(100);
    await dialog.getByRole('button', { name: 'Restaurar imagem' }).click();
  } else {
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    await expect(output).toHaveText('250%');
    await dialog.getByRole('button', { name: 'Restaurar imagem' }).click();
    // Real browser touch events: pinch starts at 100% without requiring a toolbar tap.
    const cdp = await page.context().newCDPSession(page);
    const point = (px: number, id: number) => ({ x: px, y, id });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(x - 25, 1), point(x + 25, 2)] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(x - 65, 1), point(x + 65, 2)] });
    await expect.poll(async () => parseInt((await output.textContent()) || '0')).toBeGreaterThan(200);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await dialog.getByRole('button', { name: 'Restaurar imagem' }).click();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(x + 60, 3)] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(x - 60, 3)] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(dialog.locator('.zoom-photo-navigation > span')).toHaveText('3 / 6');
  }
  await dialog.getByRole('button', { name: 'Próxima foto', exact: true }).click();
  await expect(output).toHaveText('100%');
  await viewer.focus();
  await page.keyboard.press('+');
  await expect(output).toHaveText('150%');
  await page.keyboard.press('Home');
  await expect(output).toHaveText('100%');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.gallery-main')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
