import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.CALENDAR_QA_URL||'http://127.0.0.1:3118';
const phase=process.env.CALENDAR_QA_PHASE||'after';
const out=process.env.CALENDAR_QA_OUTPUT||`.local-qa/calendar-${phase}`;
mkdirSync(out,{recursive:true});
const browser=await chromium.launch();const results=[];
async function open(width=390,lang='es',theme='light'){
 const context=await browser.newContext({viewport:{width,height:980},timezoneId:'America/New_York',reducedMotion:'reduce',serviceWorkers:'block'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 await context.addInitScript(({lang,theme})=>{localStorage.setItem('lang',lang);localStorage.setItem('theme',theme);localStorage.setItem('tz','America/New_York');localStorage.setItem('rn:analytics-consent','denied');},{lang,theme});
 const page=await context.newPage();
 await page.clock.install({time:new Date('2026-12-05T04:59:50Z')});
 return {context,page};
}
async function day(page,value){await page.locator(`[data-agenda-date][datetime="${value}"]`).waitFor();}
try{
 if(phase==='before'){
  for(const width of [1440,390]){
   const {page,context}=await open(width);await page.goto(base+'/?date=2026-12-04',{waitUntil:'domcontentloaded'});await day(page,'2026-12-04');
   await page.getByRole('button',{name:'Hoy',exact:true}).waitFor();await page.waitForTimeout(1500);
   await page.screenshot({path:`${out}/before-${width}.png`,fullPage:true});await context.close();
  }
 }
 const {page,context}=await open();
 await page.goto(base+'/?date=2026-12-01&league=urba#old-match',{waitUntil:'domcontentloaded'});await day(page,'2026-12-01');
 await page.locator('[data-date-navigation]').locator('summary').click();
 await page.locator('[data-date-navigation] select').waitFor();
 await page.waitForTimeout(500);
 // Change wall-clock only, intentionally without firing the minute timer.
 await page.clock.setSystemTime(new Date('2026-12-05T05:00:10Z'));
 await page.getByRole('button',{name:'Hoy',exact:true}).first().click();
 await page.waitForTimeout(100);
 assert.equal(await page.locator('[data-agenda-date]').getAttribute('datetime'),'2026-12-05','Today must switch immediately, before the next minute tick');
 assert.equal(new URL(page.url()).searchParams.has('date'),false);
 assert.equal(new URL(page.url()).searchParams.get('league'),'urba');
 assert.equal(new URL(page.url()).hash,'');
 results.push('Today reads fresh click time despite stale midnight clock');
 if(phase==='before')throw new Error('Expected original Today regression did not reproduce');
 await context.close();
 const labels={es:['Abrir calendario','Mes','Año','Día siguiente','Hoy','Mañana'],en:['Open calendar','Month','Year','Next day','Today','Tomorrow'],fr:['Ouvrir le calendrier','Mois','Année','Jour suivant',"Aujourd’hui",'Demain'],it:['Apri calendario','Mese','Anno','Giorno successivo','Oggi','Domani']};
 for(const width of [1440,768,390])for(const lang of ['es','en','fr','it'])for(const theme of ['rugby','light','dark']){
  const {page,context}=await open(width,lang,theme);const words=labels[lang];
  await page.goto(base+'/agenda?date=2026-12-04',{waitUntil:'domcontentloaded'});await day(page,'2026-12-04');
  const cal=page.locator('[data-agenda-calendar]');await cal.locator('summary').waitFor();
  await page.waitForFunction(()=>document.documentElement.lang===localStorage.getItem('lang'));
  await cal.locator('summary').click();await cal.locator('[data-calendar-day="2026-12-04"]').waitFor();
  assert.equal(await cal.locator('[data-calendar-day="2026-12-04"]').getAttribute('aria-current'),'date');
  assert.equal(await cal.locator('[data-calendar-day="2026-12-04"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`overflow ${width}/${lang}/${theme}`);
  const panel=await cal.locator('[role="group"]').boundingBox();assert.ok(panel.x>=0&&panel.x+panel.width<=width);
  await page.screenshot({path:`${out}/calendar-${width}-${lang}-${theme}.png`,fullPage:true});
  await page.keyboard.press('Escape');assert.equal(await cal.getAttribute('open'),null);assert.equal(await cal.locator('summary').evaluate(el=>el===document.activeElement),true);
  await cal.locator('summary').click();await cal.getByRole('spinbutton',{name:words[2],exact:true}).fill('2024');await cal.getByRole('combobox',{name:words[1],exact:true}).selectOption('02');
  await cal.locator('[data-calendar-day="2024-02-29"]').click();await day(page,'2024-02-29');assert.equal(await cal.getAttribute('open'),null);
  await page.reload({waitUntil:'domcontentloaded'});await day(page,'2024-02-29');
  await page.getByRole('button',{name:words[4],exact:true}).first().click();await day(page,'2026-12-04');
  // The arrow label is read from the existing localized control, not duplicate buttons.
  await page.locator('[data-agenda-day-controls] > button').last().click();await day(page,'2026-12-05');
  assert.ok((await page.locator('[data-agenda-relative]').innerText()).toLowerCase().includes(words[5].toLowerCase()));
  await page.clock.fastForward(21000);await day(page,'2026-12-05');
  assert.ok((await page.locator('[data-agenda-relative]').innerText()).toLowerCase().includes(words[4].toLowerCase()));
  results.push(`${width}/${lang}/${theme}: calendar, leap day, reload, Today, relative midnight, no overflow`);
  await context.close();
 }
 writeFileSync(`${out}/receipt.json`,JSON.stringify({base,phase,results},null,2));console.log(JSON.stringify({ok:true,checks:results.length,out}));
}finally{await browser.close();}
