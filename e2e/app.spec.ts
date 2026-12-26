import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const CUPS = 'ES0000INVENTED0000XX';
const FILE = `CUPS;Fecha;Hora;Consumo_kWh\n${Array.from({ length: 24 }, (_, hour) => `${CUPS};04/11/2026;${hour + 1};1,000`).join('\n')}`;

async function pretendRedElectrica(page: Page) {
  const asked: string[] = [];
  await page.route('https://apidatos.ree.es/**', async (route) => {
    asked.push(route.request().url());
    const values = Array.from({ length: 24 }, (_, hour) => ({ value: 100, datetime: `2026-11-04T${String(hour).padStart(2, '0')}:00:00.000+01:00` }));
    await route.fulfill({ json: { included: [{ id: '1001', attributes: { values } }] }, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  return asked;
}

test('a person opens their file, gets the prices and nothing about them leaves the page', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith('http://localhost:4173/') && !request.url().startsWith('data:')) outside.push(`${request.url()} ${request.postData() ?? ''}`);
  });
  const asked = await pretendRedElectrica(page);
  await page.goto('/');
  await page.getByLabel(/fichero de consumo/).setInputFiles({ name: 'mio.csv', mimeType: 'text/csv', buffer: Buffer.from(FILE) });
  await expect(page.getByText('1 día, 24 kWh')).toBeVisible();
  await page.getByRole('button', { name: 'Traer los precios oficiales' }).click();
  await expect(page.getByRole('row', { name: /^PVPC/ })).toContainText('2,40 €');
  expect(asked).toHaveLength(1);
  expect(outside).toHaveLength(1);
  expect(outside.join()).not.toContain(CUPS);
});

test('the browser refuses to talk to anybody else', async ({ page }) => {
  await page.goto('/');
  const refused = await page.evaluate(() => fetch('https://example.com/').then(() => false, () => true));
  expect(refused).toBe(true);
});

test('moving consumption with the keyboard makes the offer by periods cheaper', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('slider').focus();
  for (let n = 0; n < 4; n++) await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Mover hasta 1 kWh')).toBeVisible();
  await expect(page.getByRole('row', { name: /^Por periodos/ })).toContainText('−');
  await expect(page.getByRole('row', { name: /^Igual todo el día/ })).toContainText('=');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`passes the automatic checks of WCAG 2.2 AA and fits a small phone, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await page.getByRole('slider').press('End');
    await page.getByRole('textbox', { name: 'Precio (€/kWh)' }).fill('x');
    await page.getByText('Verlo como tabla').click();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(' ')}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}
