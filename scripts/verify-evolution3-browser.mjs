import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.EVOLUTION_QA_URL||'http://127.0.0.1:3113';
const folder=process.env.EVOLUTION_QA_OUTPUT||'.local-qa/evolution3';mkdirSync(folder,{recursive:true});
const browser=await chromium.launch();const report=[];
const initial=()=>{localStorage.setItem('lang','es');localStorage.setItem('theme','light');localStorage.setItem('tz','America/Argentina/Buenos_Aires');localStorage.setItem('rn:analytics-consent','denied');};
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:1000},timezoneId:'America/Argentina/Buenos_Aires',serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());await context.addInitScript(initial);
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  async function go(path){const res=await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:60000});assert.equal(res.status(),200,path);await page.waitForFunction(()=>document.documentElement.lang==='es');await page.locator('main h1').waitFor();if(path==='/')await page.getByRole('heading',{level:1,name:/^Rugby hoy[.]?$/}).waitFor();else if(path.startsWith('/teams/'))await page.locator('#team-upcoming').waitFor();else if(path.startsWith('/leagues/'))await page.locator('[data-competition-fixtures]').waitFor();await page.evaluate(()=>document.fonts.ready);}
  async function noOverflow(){assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${width} ${page.url()} overflow`);}
  async function reveal(root){let turns=0;while(await root.getByRole('button',{name:/Ver más días/}).count()){const before=await root.locator('h3[data-date]').count();await root.getByRole('button',{name:/Ver más días/}).click();assert.ok(await root.locator('h3[data-date]').count()>before);assert.equal(await page.evaluate(()=>document.activeElement?.matches('h3[data-date]')),true,'focus follows newly revealed day');assert.ok(++turns<100);}return turns;}
  await go('/');await page.locator('[data-agenda-state=loading]').waitFor({state:'hidden'});
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}).format(new Date());
  assert.ok(await page.getByRole('heading',{name:/hoy$/i}).count());
  assert.ok((await page.locator('main').innerText()).includes(new Date(today+'T12:00:00Z').getUTCFullYear().toString()));
  const upcoming=page.locator('[data-fixture-overview]').last();assert.ok(await upcoming.locator('h3[data-date]').count()>0);
  const firstDate=await upcoming.locator('h3[data-date]').first().getAttribute('data-date');assert.ok(firstDate>today);
  const agenda=await (await page.request.get(base+'/api/agenda?date='+today)).json();
  const hasToday=agenda.entries.some(e=>e.kind==='match'&&(e.startsAt?new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}).format(new Date(e.startsAt)):e.date)===today);
  if(!hasToday)await page.getByRole('heading',{name:'No hay partidos registrados para hoy',exact:true}).waitFor();
  await noOverflow();await page.screenshot({path:`${folder}/home-${width}.png`,animations:'disabled'});
  const total=Number((await upcoming.locator('p').first().innerText()).match(/^\d+/)[0]);const turns=await reveal(upcoming);assert.equal(await upcoming.locator('article[id^=match-]').count(),total,'every available future row reachable');
  await page.locator('[data-fixture-filters] > summary').click();const search=page.getByRole('searchbox');await search.fill('NO_RECORDED_TEAM_098765');assert.equal(await page.locator('[data-agenda-state=filtered]').count(),1);assert.equal(await page.getByRole('heading',{name:'No hay partidos registrados para hoy',exact:true}).count(),0);await search.fill('');
  await page.locator('[data-date-navigation] > summary').click();await page.getByRole('button',{name:'Día siguiente',exact:true}).click();await page.waitForURL('**date=*');assert.equal(new URL(page.url()).searchParams.get('date'),new Date(Date.parse(today+'T12:00:00Z')+86400000).toISOString().slice(0,10));
  await go('/teams/argentina?discipline=rugby-union');
  await page.locator('#team-upcoming').waitFor();assert.ok(await page.getByRole('heading',{name:/^Los Pumas[.]?$/}).count());
  const teamOrder=await page.locator('#team-upcoming,#team-results').evaluateAll(ns=>ns.map(n=>n.id));assert.deepEqual(teamOrder,['team-upcoming','team-results']);assert.ok(await page.locator('#team-upcoming [data-match-id]').count()>0);
  assert.ok(await page.locator('a[href="#team-competitions"]').count());assert.ok(await page.locator('a[href="#team-stats"]').count());assert.ok(await page.locator('a[href="/news"]').count());
  await noOverflow();await page.screenshot({path:`${folder}/pumas-${width}.png`,animations:'disabled'});
  await go('/teams/argentina-7s');assert.ok(await page.getByRole('heading',{name:/^Los Pumas 7s[.]?$/}).count());await noOverflow();await page.screenshot({path:`${folder}/pumas7s-${width}.png`,animations:'disabled'});
  assert.equal((await page.request.get(base+'/teams/argentina-xv')).status(),404,'missing source identity stays unavailable');
  await go('/teams/agen');await noOverflow();await page.screenshot({path:`${folder}/agen-${width}.png`,animations:'disabled'});
  await go('/leagues/int-six-nations');const six=page.locator('[data-competition-fixtures]');assert.ok((await six.innerText()).includes('Próxima jornada disponible'));await six.getByRole('button',{name:'Calendario',exact:true}).click();await page.getByRole('combobox',{name:'Jornada',exact:true}).selectOption('1');await page.waitForTimeout(300);const sixData=await (await page.request.get(base+'/api/leagues/int-six-nations?round=1')).json();assert.equal(sixData.matches.length,3);assert.deepEqual((await six.locator('[data-match-id]').evaluateAll(ns=>ns.map(n=>Number(n.dataset.matchId)))).sort(),sixData.matches.map(m=>m.id).sort(),'resolved round includes every match despite conflicting raw source rounds');
  await go('/leagues/fr-pro-d2');const fixtures=page.locator('[data-competition-fixtures]');await fixtures.getByRole('heading',{name:'Próximos partidos',exact:true}).waitFor();assert.ok(await fixtures.locator('[data-match-id]').count()>0);assert.ok((await fixtures.innerText()).includes('Próxima jornada disponible'));
  await noOverflow();await page.screenshot({path:`${folder}/prod2-${width}.png`,animations:'disabled'});
  await fixtures.getByRole('button',{name:'Calendario',exact:true}).click();assert.equal(await page.getByRole('combobox',{name:'Fecha',exact:true}).inputValue(),'');assert.ok(await fixtures.locator('[data-match-id]').count()>0);await reveal(fixtures);
  await fixtures.getByRole('button',{name:'Resultados',exact:true}).click();assert.ok(await fixtures.getByRole('heading',{name:'Resultados',exact:true}).count());
  await page.getByRole('button',{name:'Posiciones',exact:true}).click();assert.ok(await page.locator('.rn-standings-table tbody .rn-team-crest').count()>=16);await noOverflow();
  await go('/leagues/int-world-cup?season=2027');assert.ok((await page.locator('[data-competition-fixtures]').innerText()).includes('2027'));await noOverflow();await page.screenshot({path:`${folder}/worldcup-${width}.png`,animations:'disabled'});
  await page.getByRole('combobox',{name:'Temporada',exact:true}).selectOption('2025/2026');await page.waitForFunction(()=>location.search.includes('2025%2F2026'));await page.waitForFunction(()=>document.querySelector('[data-competition-fixtures]')?.textContent?.includes('2025/2026'));assert.ok((await page.locator('[data-competition-fixtures]').innerText()).includes('2025/2026'));assert.equal(await page.locator('[data-competition-fixtures] [data-match-id]').count(),0,'old season cannot retain 2027 fixtures');
  await go('/');await page.locator('[data-agenda-state=loading]').waitFor({state:'hidden'});
  for(const theme of ['light','dark'])for(const lang of ['es','en','fr','it']){
   await page.evaluate(({theme,lang})=>{localStorage.setItem('theme',theme);localStorage.setItem('lang',lang);dispatchEvent(new Event('theme-change'));dispatchEvent(new Event('lang-change'));},{theme,lang});await page.waitForFunction(({theme,lang})=>document.documentElement.lang===lang&&document.documentElement.classList.contains('theme-'+theme),{theme,lang});await noOverflow();
  }
  // Today can contain fixtures: exercise the empty-state ball on an explicitly unrecorded date.
  await page.evaluate(()=>{localStorage.setItem('lang','es');dispatchEvent(new Event('lang-change'));});await go('/?date=2030-01-01');await page.locator('[data-agenda-state=empty]').waitFor();
  await page.emulateMedia({reducedMotion:'no-preference'});const ball=page.locator('.rn-rugby-loader').first();await ball.evaluate(el=>el.classList.add('rn-rugby-spinning'));assert.notEqual(await ball.locator('.rn-ball-body').evaluate(el=>getComputedStyle(el).animationName),'none');await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await ball.locator('.rn-ball-body').evaluate(el=>getComputedStyle(el).animationName),'none');assert.equal(await ball.locator('.rn-ball-shadow').evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.deepEqual(errors,[]);report.push({width,total,loadMoreTurns:turns,languages:4,themes:2,errors});await context.close();
 }
 console.log(JSON.stringify({passed:true,report}));
}finally{writeFileSync(folder+'/results.json',JSON.stringify(report,null,2));await browser.close();}
