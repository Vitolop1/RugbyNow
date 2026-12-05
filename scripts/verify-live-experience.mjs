import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.CALENDAR_QA_URL||'http://127.0.0.1:3100';
assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname),'Synthetic live-state checks must use a local server');
const out='.local-qa/live-experience';mkdirSync(out,{recursive:true});
const browser=await chromium.launch();const results=[];
try{
 for(const width of [1440,390])for(const theme of ['rugby','light','dark']){
  const context=await browser.newContext({viewport:{width,height:980},timezoneId:'America/New_York',reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await context.addInitScript(({theme})=>{localStorage.setItem('lang','es');localStorage.setItem('theme',theme);localStorage.setItem('tz','America/New_York');localStorage.setItem('rn:analytics-consent','denied');},{theme});
  const page=await context.newPage();await page.clock.install({time:new Date('2026-12-04T21:00:00Z')});
  const original=await (await page.request.get(base+'/api/agenda?date=2026-12-04')).json();
  const fixture=original.entries.find(e=>e.kind==='match'&&e.startsAt&&new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date(e.startsAt))==='2026-12-04');
  assert.ok(fixture,'The test must start from a real recorded fixture identity');
  let state='LIVE',qualifier='',reading=0;
  await context.route('**/api/agenda?**',route=>{
   const stamp=new Date(Date.parse('2026-12-04T21:00:00Z')+(++reading)*1000).toISOString();
   return route.fulfill({json:{...original,checkedAt:stamp,entries:[{...fixture,status:state,minute:0,homeScore:3,awayScore:0,updatedAt:stamp,sourceUrl:'https://example.test/observed-fixture'+qualifier}]}});
  });
  await page.goto(base+'/?date=2026-12-04',{waitUntil:'domcontentloaded'});
  const row=page.locator(`article[id="${fixture.id}"]`);
  await row.locator('[data-live-status="LIVE"]').waitFor();
  assert.match(await row.innerText(),/EN VIVO.*0′/);
  assert.equal(await row.getAttribute('data-live-row'),'true');
  assert.equal(await row.evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
  assert.equal(await row.locator('.rn-live-badge>span').evaluate(e=>getComputedStyle(e).animationName),'none');
  await page.evaluate(()=>{const note=document.createElement('p');note.textContent='FIXTURE DE PRUEBA LOCAL · NO ES UN PARTIDO REAL EN VIVO';note.style.cssText='background:#ffe7a0;color:#222;text-align:center;padding:8px';document.body.prepend(note);});
  await page.screenshot({path:`${out}/live-${width}-${theme}.png`});
  async function poll(){await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));}
  state='HT';await poll();await row.locator('[data-live-status="HT"]').waitFor();assert.match(await row.innerText(),/EN VIVO.*Entretiempo/i);
  state='FT';await poll();await row.locator('.rn-live-badge').waitFor({state:'detached'});assert.equal(await row.getAttribute('data-live-row'),null);
  // Explicit terminal evidence must take precedence even when a provider's base state is stale LIVE.
  state='LIVE';qualifier='#rn_status=after-extra-time';await poll();
  await page.waitForFunction(id=>document.getElementById(id)?.textContent.includes('Final tras prórroga'),fixture.id);
  assert.equal(await row.locator('.rn-live-badge').count(),0);assert.equal(await row.getAttribute('data-live-row'),null);
  results.push(`${width}/${theme}: LOCAL FIXTURE LIVE minute zero → HT → FT, terminal qualifier, reduced motion`);
  await context.close();
 }
 writeFileSync(out+'/receipt.json',JSON.stringify({base,synthetic:true,productionLiveSpeedVerified:false,results},null,2));console.log(JSON.stringify({ok:true,synthetic:true,checks:results.length}));
}finally{await browser.close();}
