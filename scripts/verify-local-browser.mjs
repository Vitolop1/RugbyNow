import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const base = 'http://127.0.0.1:3100';
const phase = process.argv[2] === 'before' ? 'before' : 'after';
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
let blocked = 0;
const searchWidths = [];
await context.route('**/*', route => {
  const url = new URL(route.request().url());
  if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return route.continue();
  blocked++;
  return route.abort('blockedbyclient');
});
await context.addInitScript(() => { localStorage.setItem('lang', 'es'); localStorage.setItem('tz', 'America/Argentina/Buenos_Aires'); });
mkdirSync('.local-qa/screenshots', { recursive: true });
try {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const [name, viewport] of [['desktop', { width: 1440, height: 1000 }], ['mobile', { width: 390, height: 844 }]]) {
    await page.setViewportSize(viewport);
    const response = await page.goto(`${base}/news`, { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200);
    await page.getByRole('heading', { name: /^Noticias de rugby/ }).waitFor();
    await page.getByText('Fuentes internacionales', { exact: true }).click();
    assert.ok(await page.getByRole('link', { name: /Irish Rugby/ }).count());
    await page.getByRole('combobox', { name: 'Mercado de la fuente' }).selectOption('NZ');
    assert.ok(await page.getByRole('link', { name: /All Blacks/ }).count());
    await page.getByRole('combobox', { name: 'Mercado de la fuente' }).selectOption('');
    if (!await page.locator('.rn-news-health').evaluate(node => node.open)) await page.locator('.rn-news-health > summary').click();
    assert.ok((await page.locator('.rn-news-health').innerText()).includes('ESPN'));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${name} horizontal overflow`);
    if (phase === 'after' && name === 'mobile') {
      const width = (await page.getByRole('searchbox', { name: 'Buscar noticias' }).boundingBox()).width;
      assert.ok(width >= 300, 'mobile news search must remain usable');
      searchWidths.push({ viewport: viewport.width, searchWidth: width });
    }
    await page.screenshot({ path: `.local-qa/screenshots/news-${phase}-${name}.png`, fullPage: true });
    await page.goto(`${base}/watch`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Plataformas y guías oficiales' }).waitFor();
    await page.getByRole('combobox', { name: 'País para consultar' }).selectOption('FR');
    assert.ok(await page.getByRole('link', { name: /CANAL\+/ }).count());
    assert.ok(await page.getByText('Partido sin verificar', { exact: true }).count());
    const contrast = await page.locator('.rn-watch-directory .rn-status-warning').first().evaluate(element => {
      const style = getComputedStyle(element);
      const luminance = color => {
        const channels = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(n => n / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
        return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
      };
      const a = luminance(style.color), b = luminance(style.backgroundColor);
      return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    });
    assert.ok(contrast >= 4.5, `${name} unverified viewing status contrast: ${contrast}`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${name} watch horizontal overflow`);
    await page.screenshot({ path: `.local-qa/screenshots/watch-${phase}-${name}.png`, fullPage: true });
    await page.goto(`${base}/?date=2026-11-29`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: /^Partidos del día$/ }).waitFor();
    const reject = page.getByRole('button', { name: 'Rechazar', exact: true });
    if (await reject.isVisible()) await reject.click();
    const save = page.getByRole('button', { name: /^Guardar:/ }).first();
    await save.click();
    await page.locator('[data-fixture-filters] > summary').click();
    await page.getByRole('button', { name: 'Favoritos', exact: true }).click();
    assert.ok(await page.locator('article[id^="match-"]').count(), 'saved fixture must remain visible');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${name} agenda overflow`);
    await page.screenshot({ path: `.local-qa/screenshots/agenda-${phase}-${name}.png`, fullPage: true });
    await page.getByRole('button', { name: /^Quitar de favoritos:/ }).first().click();
  }
  for (const path of ['/sitemap.xml', '/core-sitemap.xml']) {
    const response = await page.request.get(`${base}${path}`);
    assert.equal(response.status(), 200);
    const xml = await response.text();
    assert.ok(xml.includes('<loc>'));
    assert.equal(xml.includes('<lastmod>'), false);
  }
  assert.deepEqual(errors, [], 'browser page errors');
  console.log(JSON.stringify({ passed: true, phase, desktop: 1440, mobile: 390, searchWidths, agendaFavorites: true, blockedExternalRequests: blocked, pageErrors: errors.length }));
} finally { await browser.close(); }
