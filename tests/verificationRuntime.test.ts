import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const patch='scripts/autopilot/apply-pdd-code-target.py';
function fixture(version='0.1.57'){
 const folder=mkdtempSync(join(tmpdir(),'rn-pdd-gate-'));mkdirSync(join(folder,'src/autopilot'),{recursive:true});writeFileSync(join(folder,'package.json'),JSON.stringify({version}));const file=join(folder,'src/autopilot/verify-gate.mjs');writeFileSync(file,"before\nrun([pddBin, 'test']);\nafter\n");return {folder,file};
}
test('an occupied real QA port is rejected without stopping or contacting its owner',async()=>{
 let requests=0;const server=createServer((_req,res)=>{requests++;res.end('existing owner');});await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(3100,'127.0.0.1',resolve);});
 try{const child=spawnSync(process.execPath,['scripts/verify-browser-suite.mjs'],{encoding:'utf8',timeout:15000});assert.equal(child.status,1);assert.match(child.stderr,/EADDRINUSE|address already in use/);assert.equal(requests,0);assert.equal(server.listening,true);assert.equal(await(await fetch('http://127.0.0.1:3100')).text(),'existing owner');}finally{await new Promise<void>(resolve=>server.close(()=>resolve()));}
});
test('verification CLIs reject unexpected arguments rather than interpreting a command',()=>{
 for(const file of ['scripts/verify-browser-suite.mjs','scripts/verify-autopilot.mjs']){const child=spawnSync(process.execPath,[file,'--unexpected'],{encoding:'utf8',timeout:15000});assert.equal(child.status,2);assert.match(child.stderr,/No arguments accepted/);}
});
test('local PDD correction preserves every byte except the explicit code-target argv and is idempotent',()=>{
 const {folder,file}=fixture();const before=readFileSync(file,'utf8');
 try{const first=spawnSync('python3',[patch,folder],{encoding:'utf8'});assert.equal(first.status,0,first.stderr);assert.equal(readFileSync(file,'utf8'),before.replace("[pddBin, 'test']","[pddBin, 'test', '--target', 'code']"));assert.equal(readFileSync(file+'.rugbynow-original','utf8'),before);const second=spawnSync('python3',[patch,folder],{encoding:'utf8'});assert.equal(second.status,0,second.stderr);assert.match(second.stdout,/already present/);}finally{rmSync(folder,{recursive:true,force:true});}
});
test('unknown PDD versions and escaping symlinks are rejected without modifying the source',()=>{
 for(const version of ['0.1.58','0.1.56']){const {folder,file}=fixture(version);const before=readFileSync(file,'utf8');try{const r=spawnSync('python3',[patch,folder],{encoding:'utf8'});assert.equal(r.status,1);assert.equal(readFileSync(file,'utf8'),before);}finally{rmSync(folder,{recursive:true,force:true});}}
 const {folder,file}=fixture();const external=mkdtempSync(join(tmpdir(),'rn-outside-gate-'));const other=join(external,'gate.mjs');writeFileSync(other,'outside source');rmSync(file);symlinkSync(other,file);
 try{const r=spawnSync('python3',[patch,folder],{encoding:'utf8'});assert.equal(r.status,1);assert.equal(readFileSync(other,'utf8'),'outside source');}finally{rmSync(folder,{recursive:true,force:true});rmSync(external,{recursive:true,force:true});}
});

test('the PDD adapter preserves CRLF bytes and refuses a conflicting backup after patching', () => {
 const {folder, file} = fixture();
 const original = "before\r\nrun([pddBin, 'test']);\r\nafter\r\n";
 const backup = file + '.rugbynow-original';
 try {
  writeFileSync(file, original);
  const first = spawnSync('python3', [patch, folder], {encoding: 'utf8'});
  assert.equal(first.status, 0, first.stderr);
  const expected = original.replace("[pddBin, 'test']", "[pddBin, 'test', '--target', 'code']");
  assert.equal(readFileSync(file, 'utf8'), expected);
  assert.equal(readFileSync(backup, 'utf8'), original);
  writeFileSync(backup, 'conflicting backup');
  const second = spawnSync('python3', [patch, folder], {encoding: 'utf8'});
  assert.equal(second.status, 1, second.stderr);
  assert.equal(readFileSync(file, 'utf8'), expected);
  assert.equal(readFileSync(backup, 'utf8'), 'conflicting backup');
 } finally {
  rmSync(folder, {recursive: true, force: true});
 }
});

test('autopilot cleans up stubborn descendants after child failure and on both signals', async () => {
 const folder = mkdtempSync(join(tmpdir(), 'rn-verify-processes-'));
 const marker = join(folder, 'pid');
 // The subprocess spawns a real descendant that ignores SIGTERM in the same group.
 writeFileSync(join(folder, 'npm'), `#!${process.execPath}
 const { spawn } = require('node:child_process');
 spawn(process.execPath, ['-e', "process.on('SIGTERM', () => {}); process.on('SIGHUP', () => {}); require('node:fs').writeFileSync(process.env.VERIFY_TEST_MARKER, String(process.pid)); setInterval(() => {}, 1000)"], {stdio: 'ignore'}).unref();
 if (process.env.VERIFY_TEST_FAIL === '1') {
  const timer = setInterval(() => {
   if (require('node:fs').existsSync(process.env.VERIFY_TEST_MARKER)) {
    clearInterval(timer);
    process.exit(7);
   }
  }, 10);
 } else {
  setInterval(() => {}, 1000);
 }
 `, {mode: 0o700});
 try {
  const cases = [[null, 7], ['SIGINT', 130], ['SIGTERM', 143]] as const;
  for (const [signal, expected] of cases) {
   const child = spawn(process.execPath, ['scripts/verify-autopilot.mjs'], {
    env: {...process.env, PATH: folder + ':' + process.env.PATH,
     VERIFY_TEST_MARKER: marker, VERIFY_TEST_FAIL: signal ? '0' : '1'},
    stdio: 'ignore',
   });
   const exit = new Promise(resolve => child.once('exit', (code, bySignal) => resolve([code, bySignal])));
   let pid: number | undefined;
   try {
    for (let i = 0; i < 500 && !pid; i++) {
     try { pid = Number(readFileSync(marker, 'utf8')); } catch { await delay(10); }
    }
    assert.ok(pid && pid > 1, 'the real descendant started');
    if (signal) {
     child.kill(signal);
     await delay(50);
     child.kill(signal);
    }
    const actual = await Promise.race([exit, delay(5000, 'timeout', {ref: false})]);
    assert.deepEqual(actual, [expected, null]);
    // A killed orphan can remain a zombie until the host's PID 1 reaps it.
    let state: string | undefined;
    for (let i = 0; i < 100; i++) {
     try { state = readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1][0]; }
     catch { state = undefined; }
     if (!state || state === 'Z') break;
     await delay(10);
    }
    assert.ok(!state || state === 'Z', `descendant ${pid} still running after exit ${expected}`);
   } finally {
    if (pid && pid > 1) {
     try { process.kill(pid, 'SIGKILL'); } catch {}
    }
    child.kill('SIGKILL');
    await exit;
    rmSync(marker, {force: true});
   }
  }
 } finally {
  rmSync(folder, {recursive: true, force: true});
 }
});
