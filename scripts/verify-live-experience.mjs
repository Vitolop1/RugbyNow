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
  state='LIVE';qualifier='#rn_status=extra-time';await poll();await row.locator('[data-live-status="extra-time"]').waitFor();assert.match(await row.innerText(),/Prórroga 0′/);
  await page.locator('[data-fixture-filters] > summary').click();await page.getByRole('button',{name:/^En juego/i}).click();await row.waitFor();
  state='FT';qualifier='';await poll();await page.getByRole('button',{name:'Todos',exact:true}).click();await row.locator('.rn-live-badge').waitFor({state:'detached'});assert.equal(await row.getAttribute('data-live-row'),null);
  // Explicit terminal evidence must take precedence even when a provider's base state is stale LIVE.
  state='LIVE';qualifier='#rn_status=after-extra-time';await poll();
  await page.waitForFunction(id=>document.getElementById(id)?.textContent.includes('Final tras prórroga'),fixture.id);
  assert.equal(await row.locator('.rn-live-badge').count(),0);assert.equal(await row.getAttribute('data-live-row'),null);
  results.push(`${width}/${theme}: LOCAL FIXTURE LIVE minute zero → HT → FT, terminal qualifier, reduced motion`);
  await context.close();
 }
 for(const surface of ['team','league']){
  const context=await browser.newContext({viewport:{width:390,height:980},timezoneId:'America/New_York',serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await context.addInitScript(()=>{localStorage.setItem('lang','es');localStorage.setItem('tz','America/New_York');localStorage.setItem('rn:analytics-consent','denied');});
  const page=await context.newPage();await page.clock.install({time:new Date('2026-12-04T21:00:00Z')});
  const league=await (await page.request.get(base+'/api/leagues/fr-pro-d2?view=calendar')).json();
  const fixture=league.matches.find(m=>m.match_date==='2026-12-04');assert.ok(fixture);
  const slug=fixture.home_team.slug;
  const team=surface==='team'?await (await page.request.get(base+'/api/teams/'+slug)).json():null;
  let status='LIVE',qualifier='#rn_status=extra-time',tick=0,old=false;
  await context.route(surface==='team'?'**/api/teams/'+slug+'?**':'**/api/leagues/fr-pro-d2?**',route=>{
   const m={...fixture,competition:league.competition,status,minute:95,home_score:24,away_score:24,source_url:'https://example.test/local'+qualifier,updated_at:old?'2026-12-04T20:00:00Z':new Date(Date.parse('2026-12-04T21:00:00Z')+(++tick)*1000).toISOString()};
   const payload=surface==='league'?{...league,matches:[m]}:{...team,recentMatches:status==='FT'?[m]:[],upcomingMatches:status==='FT'?[]:[m]};
   return route.fulfill({json:payload});
  });
  if(surface==='team'){
   // Keep team endpoint static: the changing sports observation must arrive through the real agenda overlay wiring.
   await context.unroute('**/api/teams/'+slug+'?**');
   await context.route('**/api/teams/'+slug+'?**',r=>r.fulfill({json:{...team,recentMatches:[],upcomingMatches:[{...fixture,competition:league.competition,status:'NS',minute:null,home_score:null,away_score:null,source_url:null,updated_at:null}]}}));
   const agenda=await (await page.request.get(base+'/api/agenda?date=2026-12-04')).json();
   await context.route('**/api/agenda?**',r=>r.fulfill({json:{...agenda,entries:[{kind:'match',id:'match-'+fixture.id,matchId:fixture.id,competitionSlug:'fr-pro-d2',homeSlug:fixture.home_team.slug,awaySlug:fixture.away_team.slug,status,minute:95,homeScore:24,awayScore:24,sourceUrl:'https://example.test/local'+qualifier,updatedAt:old?'2026-12-04T20:00:00Z':new Date(Date.parse('2026-12-04T21:00:00Z')+(++tick)*1000).toISOString()}]}}));
  }
  await page.goto(base+(surface==='team'?'/teams/'+slug:'/leagues/fr-pro-d2'),{waitUntil:'domcontentloaded'});
  const row=page.locator(surface==='team'?`[data-match-id="${fixture.id}"]`:`.rn-league-match`).first();
  await row.locator('[data-live-status="extra-time"]').waitFor();await row.getByText('Prórroga 95′',{exact:false}).waitFor();assert.match(await row.innerText(),/Prórroga 95′/);
  status='FT';qualifier='';await page.clock.fastForward(16000);await row.locator('.rn-live-badge').waitFor({state:'detached'});
  status='LIVE';old=true;await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await page.waitForTimeout(500);assert.equal(await row.locator('.rn-live-badge').count(),0);
  results.push(`${surface}: LOCAL FIXTURE exact API route, extra-time minute, automatic FT, rejection of stale LIVE`);
  await context.close();
 }
 writeFileSync(out+'/receipt.json',JSON.stringify({base,synthetic:true,productionLiveSpeedVerified:false,results},null,2));console.log(JSON.stringify({ok:true,synthetic:true,checks:results.length}));
}finally{await browser.close();}
