import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const phase=process.argv[2]||'before', base=process.env.RELEASE_QA_URL||'http://127.0.0.1:3110';
const folder=`docs/evidence/release-20261201/${phase}`;mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true});const report=[];
try{
for(const width of [1440,390]){
 const context=await browser.newContext({viewport:{width,height:width===390?844:1000},timezoneId:'America/Argentina/Buenos_Aires',serviceWorkers:'block'});
 await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
 await context.addInitScript(()=>{localStorage.setItem('lang','es');localStorage.setItem('tz','America/Argentina/Buenos_Aires');localStorage.setItem('theme','light');localStorage.setItem('rn:analytics-consent','denied');});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [name,path] of [['agenda','/?date=2026-10-17'],['league','/leagues/fr-pro-d2'],['settings','/settings']]){
  const response=await page.goto(base+path,{waitUntil:'networkidle'});assert.equal(response.status(),200);
  await page.waitForFunction(()=>document.documentElement.lang==='es');
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  if(phase==='after')assert.equal(overflow,false,`${width} ${name} overflow`);
  const broken=await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.getAttribute('src')));
  if(phase==='after')assert.deepEqual(broken,[],`${width} ${name} broken images`);
  const rows=await page.locator('article[id^="match-"]').count();
  await page.screenshot({path:`${folder}/${name}-${width}-viewport.png`,animations:'disabled'});
  await page.screenshot({path:`${folder}/${name}-${width}.png`,fullPage:true,animations:'disabled'});
  report.push({width,name,status:response.status(),overflow,broken,rows});
 }
 if(phase==='after')assert.deepEqual(errors,[],`${width} page errors`);
 report.push({width,errors});await context.close();
}
writeFileSync(`${folder}/results.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
