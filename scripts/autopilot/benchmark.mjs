import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(join(process.cwd(), 'package.json'));
const { chromium } = require('playwright');
const sources = [
  ['rugbyrama','https://www.rugbyrama.fr/',['rugbyrama.fr']],
  ['flashscore','https://www.flashscore.com/rugby-union/',['flashscore.com']],
  ['sofascore','https://www.sofascore.com/rugby',['sofascore.com']],
  ['rugbypass','https://www.rugbypass.com/',['rugbypass.com']],
  ['espn','https://www.espn.com/rugby/',['espn.com','espncdn.com']],
  ['allrugby','https://all.rugby/',['all.rugby']],
  ['statbunker','https://rugby.statbunker.com/',['statbunker.com']],
  ['reddit','https://www.reddit.com/r/rugbyunion/',['reddit.com','redditstatic.com','redditmedia.com']],
];
const output = process.argv[2];
if (!output) throw new Error('A private output directory is required');
mkdirSync(output, { recursive: true });
const week = Math.floor(Date.now() / (7 * 86400000));
const selected = [sources[(week * 2) % sources.length],sources[(week * 2 + 1) % sources.length]];
const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const [name,url,domains] of selected) {
    const context = await browser.newContext({ viewport: {width:1440,height:1000} });
    let requests = 0, blocked = 0;
    await context.route('**/*', route => {
      const u = new URL(route.request().url());
      if (++requests > 80 || !domains.some(domain=>u.hostname===domain||u.hostname.endsWith('.'+domain))) { blocked++; return route.abort(); }
      return route.continue();
    });
    const page = await context.newPage();
    const result = {name,url,checkedAt:new Date().toISOString(),screenshots:[]};
    try {
      const response = await page.goto(url,{waitUntil:'domcontentloaded',timeout:25000});
      result.status = response?.status() ?? null;
      if ([401,403,429].includes(result.status)) { result.limit='Access restricted; no bypass or retry'; }
      else {
        await page.waitForTimeout(1500);
        result.title = await page.title();
        const text = (await page.locator('body').innerText()).slice(0,5000);
        if (/access denied|verification failed|verify (?:that )?you(?:'re| are)|not a robot|enable javascript/i.test(text)) {
          result.limit='Access verification content despite HTTP success; design not observed. No bypass or retry.';
          result.accessVerification=true;
        }
        result.headings = (await page.locator('h1,h2').allTextContents()).map(t=>t.trim().slice(0,120)).filter(Boolean).slice(0,15);
        for (const [label,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]) {
          await page.setViewportSize(viewport);
          const path = join(output,`${name}-${label}.png`);
          await page.screenshot({path,fullPage:false});
          result.screenshots.push(path);
        }
        result.limit ??= 'First-party requests only; blocked third parties may change appearance. No login or ad interactions.';
      }
    } catch (error) { result.error=String(error.message).slice(0,220); }
    result.requests=requests; result.blocked=blocked;
    results.push(result);
    await context.close();
  }
} finally { await browser.close(); }
writeFileSync(join(output,'benchmark.json'),JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify({sources:results.length,output}));
