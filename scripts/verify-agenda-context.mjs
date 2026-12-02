import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.AGENDA_QA_URL||'http://127.0.0.1:3117';
const phase=process.env.AGENDA_QA_PHASE||'after';
const out=process.env.AGENDA_QA_OUTPUT||`.local-qa/agenda-context/${phase}`;mkdirSync(out,{recursive:true});
const browser=await chromium.launch();const reports=[];
try{
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:width>600?1000:900},serviceWorkers:'block',timezoneId:'America/Argentina/Buenos_Aires'});
  await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  await context.addInitScript(()=>{localStorage.setItem('lang','es');localStorage.setItem('theme','light');localStorage.setItem('tz','America/Argentina/Buenos_Aires');localStorage.setItem('rn:analytics-consent','denied');});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const res=await page.goto(base,{waitUntil:'networkidle'});assert.equal(res.status(),200);await page.waitForTimeout(900);
  
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}).format(new Date());
  const data=await (await page.request.get(base+'/api/agenda?date='+today)).json();
  const future=data.entries.filter(e=>e.kind==='match'&&e.date>today&&e.startsAt).sort((a,b)=>a.startsAt.localeCompare(b.startsAt));assert.ok(future.length);
  const date=future[0].date;
  for(const path of ['/',`/?date=${date}`]){
   await page.goto(base+path,{waitUntil:'networkidle'});await page.waitForTimeout(700);
   for(const theme of ['light','dark']){
    await page.evaluate(theme=>{localStorage.setItem('theme',theme);dispatchEvent(new Event('theme-change'));},theme);
    await page.waitForFunction(theme=>document.documentElement.classList.contains('theme-'+theme),theme);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${width} ${theme} overflow`);
    await page.screenshot({path:`${out}/${path==='/'?'today':'recorded-day'}-${width}-${theme}.png`,type:'png',animations:'disabled'});
   }
  }
  if(phase==='after'){
   await page.goto(base,{waitUntil:'networkidle'});await page.waitForTimeout(500);
   const upcoming=page.locator('[data-home-upcoming]');assert.ok(await upcoming.locator('[data-agenda-competition]').count()>0,'future fixtures retain competition headings');
   const crest=upcoming.locator('.rn-team-crest').first();assert.ok(await crest.evaluate(e=>e.getBoundingClientRect().width)>=32,'larger actual crest');
   const rows=await upcoming.locator('article[id^="match-"]').evaluateAll(ns=>ns.map(n=>n.id));
   const beforeCount=rows.length;await upcoming.getByRole('button',{name:'Ver más días'}).click();assert.ok(await upcoming.locator('article[id^="match-"]').count()>beforeCount);
   const allRows=await upcoming.locator('article[id^="match-"]').evaluateAll(ns=>ns.map(n=>n.id));
   if(width<=800){await page.locator('[data-competition-explorer]>summary').click();await page.getByRole('navigation',{name:'Competiciones'}).waitFor();}
   const nav=page.getByRole('navigation',{name:'Competiciones'});await nav.getByText('Europa',{exact:true}).click();
   const filter=nav.locator('[data-navigation-group="europe"] [data-competition-choice="fr-pro-d2"]');await filter.click();
   const dayOf=e=>e.startsAt?new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}).format(new Date(e.startsAt)):e.date;
   const eligible=data.entries.filter(e=>e.kind==='match'&&e.competitionSlug==='fr-pro-d2'&&dayOf(e)>today&&!['FT','CANC'].includes(e.status));
   const expectedDays=[...new Set(eligible.map(dayOf))].sort();
   const visibleDays=await upcoming.locator('h3[data-date]').evaluateAll(ns=>ns.map(n=>n.dataset.date));
   assert.deepEqual(visibleDays,expectedDays.slice(0,visibleDays.length),'filtered dates retain first available days');assert.ok(visibleDays.length>0);
   const expectedRows=eligible.filter(e=>visibleDays.includes(dayOf(e))).sort((a,b)=>dayOf(a).localeCompare(dayOf(b))||(a.startsAt===null?Infinity:Date.parse(a.startsAt))-(b.startsAt===null?Infinity:Date.parse(b.startsAt))||a.id.localeCompare(b.id)).map(e=>e.id);
   const filteredRows=await upcoming.locator('article[id^="match-"]').evaluateAll(ns=>ns.map(n=>n.id));
   assert.deepEqual(filteredRows,expectedRows,'exact selected fixture identities; no other competition remains');
   assert.ok((await upcoming.locator('[data-agenda-competition]').evaluateAll(ns=>ns.map(n=>n.dataset.agendaCompetition))).every(slug=>slug==='fr-pro-d2'));
   assert.equal(await filter.getAttribute('aria-pressed'),'true');
   const allButton=nav.getByRole('button',{name:'Todos los partidos',exact:true});await allButton.click();
   assert.deepEqual(await upcoming.locator('article[id^="match-"]').evaluateAll(ns=>ns.map(n=>n.id)),allRows,'All restores every previously visible row');
   const europe=nav.locator('[data-navigation-group="europe"]');if(!await europe.evaluate(n=>n.open))await europe.locator('summary').click();
   const leagueRow=filter.locator('..');const star=leagueRow.locator('.rn-nav-star');const originallyFollowed=await star.getAttribute('aria-pressed')==='true';
   if(originallyFollowed)await star.click();
   await star.click();assert.equal(await star.getAttribute('aria-pressed'),'true');
   const following=nav.locator('details').filter({has:page.locator('summary').filter({hasText:'Mis equipos y ligas'})});
   const followedChoice=following.locator('[data-competition-choice="fr-pro-d2"]');await followedChoice.waitFor({state:'visible'});await followedChoice.click();
   assert.deepEqual(await upcoming.locator('article[id^="match-"]').evaluateAll(ns=>ns.map(n=>n.id)),filteredRows,'followed league opens the same exact fixture set');
   await star.click();assert.equal(await star.getAttribute('aria-pressed'),'false');assert.equal(await followedChoice.count(),0,'unfollow removes league from followed group');
   if(originallyFollowed)await star.click();
   await allButton.click();assert.deepEqual(await upcoming.locator('article[id^="match-"]').evaluateAll(ns=>ns.map(n=>n.id)),allRows);
   for(const lang of ['en','fr','it','es']){
    await page.evaluate(lang=>{localStorage.setItem('lang',lang);dispatchEvent(new Event('lang-change'));},lang);
    await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
    await page.evaluate(()=>{localStorage.setItem('rn:personalization',JSON.stringify({textSize:'large',density:'comfortable'}));dispatchEvent(new Event('rugby-preferences'));});
    for(const theme of ['light','dark','rugby']){
     await page.evaluate(theme=>{localStorage.setItem('theme',theme);dispatchEvent(new Event('theme-change'));},theme);
     await page.waitForFunction(theme=>document.documentElement.classList.contains('theme-'+theme),theme);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${width} ${lang} ${theme} large text overflow`);
    }
   }
  }
  assert.deepEqual(errors,[]);reports.push({width,date,phase,errors});await context.close();
 }
 console.log(JSON.stringify({passed:true,reports}));
}finally{writeFileSync(out+'/results.json',JSON.stringify(reports,null,2));await browser.close();}
