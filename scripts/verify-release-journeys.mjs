import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.RELEASE_QA_URL||'http://127.0.0.1:3100';
const browser=await chromium.launch();const report=[];
const folder='docs/evidence/release-20261201/journeys';mkdirSync(folder,{recursive:true});
try {
for(const width of [1440,390,320]){
 const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',timezoneId:'America/Argentina/Buenos_Aires'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await context.addInitScript(()=>{localStorage.setItem('lang','es');localStorage.setItem('tz','America/Argentina/Buenos_Aires');localStorage.setItem('rn:analytics-consent','denied');});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const ids=async()=>await page.locator('section[aria-label="Agenda"] article[id^="match-"]').evaluateAll(rows=>rows.map(r=>r.id).sort());
 await page.goto(base+'/?date=2026-10-17',{waitUntil:'networkidle'});const rootIds=await ids();assert.ok(rootIds.length>0);
 const rootCanonical=await page.locator('link[rel="canonical"]').getAttribute('href');assert.equal(rootCanonical,'https://rugby-now.com');
 await page.locator('[data-fixture-filters] > summary').click();
 const search=page.getByRole('searchbox');await search.fill('Toulouse');
 const next=page.getByRole('button',{name:'Día siguiente',exact:true});await next.click();
 assert.equal(await search.inputValue(),'Toulouse');assert.equal(new URL(page.url()).searchParams.get('date'),'2026-10-18');
 await page.goto(base+'/agenda?date=2026-10-17',{waitUntil:'networkidle'});assert.deepEqual(await ids(),rootIds,'home and calendar retain the exact selected-day fixtures; complete future IDs are checked by verify-simplicity');
 assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://rugby-now.com/agenda');
 const sic=page.locator('article#match-15889');
 await sic.locator('details summary').click();
 await sic.getByText('Disney+',{exact:true}).waitFor();
 assert.equal(await sic.locator('a[href="https://www.disneyplus.com/"]').count(),1,'the exact SIC match retains its actionable official platform');
 assert.ok(await sic.getByText(/Norte Rugby/).count(),'the official platform retains its editorial evidence');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:`${folder}/tv-${width}.png`,animations:'disabled'});
 for(const theme of ['light','dark'])for(const lang of ['es','en','fr','it']){
  await page.evaluate(({theme,lang})=>{localStorage.setItem('theme',theme);localStorage.setItem('lang',lang);window.dispatchEvent(new Event('theme-change'));window.dispatchEvent(new Event('lang-change'));},{theme,lang});
  await page.waitForFunction(({theme,lang})=>document.documentElement.lang===lang&&document.documentElement.classList.contains('theme-'+theme),{theme,lang});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${width} ${theme} ${lang} overflow`);
 }
 await page.goto(base+'/leagues/fr-pro-d2?view=standings',{waitUntil:'networkidle'});
 const standings=page.locator('.rn-standings-table');
 if(!await standings.isVisible())await page.getByRole('button',{name:/^(Classifica|Posiciones|Standings|Classement)$/}).click();
 assert.ok(await standings.locator('tbody .rn-team-crest').count()>=16);
 const frames=await standings.locator('.rn-team-crest').evaluateAll(xs=>xs.map(x=>({w:x.getBoundingClientRect().width,h:x.getBoundingClientRect().height})));
 assert.ok(frames.every(f=>f.w===26&&f.h===26),'fixed crest frames');
 await page.screenshot({path:`${folder}/standings-dark-${width}.png`,animations:'disabled'});
 assert.deepEqual(errors,[]);report.push({width,rows:rootIds.length,languages:4,themes:2,crests:frames.length,errors});await context.close();
}
const request=await browser.newContext();
for(const id of ['16913oops','16913.5','9007199254740992'])assert.equal((await request.request.get(base+'/api/matches/'+id)).status(),400);
assert.equal((await request.request.get(base+'/leagues/does-not-exist')).status(),404);
const player=await request.request.get(base+'/players/lnr-unknown');assert.equal(player.status(),404);
const og=await request.request.get(base+'/opengraph-image');assert.equal(og.status(),200);assert.match(og.headers()['content-type'],/image\/png/);
await request.close();
writeFileSync(`${folder}/results.json`,JSON.stringify(report,null,2));console.log(JSON.stringify({passed:true,report,apiMalformedIds:3,unknownEntities404:true,socialPng:true},null,2));
} finally {await browser.close();}
