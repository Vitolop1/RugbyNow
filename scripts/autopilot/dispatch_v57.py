#!/usr/bin/python3
import fcntl, json, os, re, subprocess, sys, time
from pathlib import Path
home=Path.home(); repo=home/'rugbynow'; state=home/'.local/state/rugbynow-autopilot-v57'
state.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(home/'.local/lib/rugbynow-autopilot'))
from quota_policy import probe
env=dict(os.environ,PATH=str(home/'.local/bin')+':/usr/local/bin:/usr/bin:/bin',PDD_RUNTIME_URL='https://127.0.0.1:9',NEXT_TELEMETRY_DISABLED='1',WRANGLER_SEND_METRICS='false')
pdd=[str(home/'.local/bin/node'),str(home/'.local/lib/pdd-next/node_modules/@promptdriven/pdd/bin/pdd.mjs')]
with (state/'dispatch.lock').open('a') as lock:
    try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    except BlockingIOError: sys.exit(0)
    control=state/'enabled'
    if not control.exists(): sys.exit(0)
    pause=state/'quota-pause.json'
    if pause.exists() and json.loads(pause.read_text()).get('retryAt',0)>time.time(): sys.exit(0)
    quota=probe()
    if not quota['ok']: pause.write_text(json.dumps(quota)+'\n'); print(json.dumps(quota)); sys.exit(0)
    if pause.exists(): pause.unlink()
    subprocess.run(['git','fetch','origin','main'],cwd=repo,env=env,check=True)
    prs=json.loads(subprocess.run(['gh','pr','list','--repo','Vitolop1/RugbyNow','--state','open','--limit','100','--json','number,closingIssuesReferences,body'],env=env,text=True,capture_output=True,check=True).stdout)
    if len(prs)>=100: raise RuntimeError('PR read limit reached; hold rather than risk duplicate work')
    covered={item['number'] for pr in prs for item in pr.get('closingIssuesReferences',[])}
    for pr in prs:
        covered.update(int(n) for n in re.findall(r'(?i)\b(?:closes|fixes|resolves)\s+#(\d+)',pr.get('body','')))
    # PR84 stays pending. Respect #85's saved cooldown without deleting history.
    issues=json.loads(subprocess.run(['gh','issue','list','--repo','Vitolop1/RugbyNow','--state','open','--label','pdd:autopilot','--limit','100','--json','number,title,body,labels'],env=env,text=True,capture_output=True,check=True).stdout)
    eligible=[]
    for issue in issues:
        number=issue['number']; labels={l['name'] for l in issue['labels']}
        if (state/('hold-'+str(number)+'.json')).exists(): continue
        if number==32 or number in covered or labels & {'pdd:external','pdd:approval','pdd:needs-decision','pdd:working'}: continue
        if number==85 and time.time()<1796234358: continue
        eligible.append(issue)
    eligible.sort(key=lambda i:(i['number']!=86,i['number']))
    if not eligible: print('No eligible task; zero model calls.'); sys.exit(0)
    issue=eligible[0]['number']
    (state/'checkpoint.json').write_text(json.dumps({'issue':issue,'startedAt':time.time(),'mode':'observe','provider':'codex'})+'\n')
    print('PDD0.1.57 observe tick issue '+str(issue),flush=True)
    result=subprocess.run([*pdd,'autopilot','tick','--issue',str(issue),'--mode','observe','--provider','codex','--json'],cwd=repo,env=env,text=True,capture_output=True)
    (state/('tick-'+str(issue)+'-'+str(int(time.time()))+'.json')).write_text(result.stdout+'\n'+result.stderr)
    if result.returncode and re.search(r'(?i)quota|usage.limit|resource_exhausted|rate.limit',result.stdout+result.stderr):
        result_quota=probe()
        pause.write_text(json.dumps(result_quota if not result_quota['ok'] else {'ok':False,'reason':'provider_specific_limit','retryAt':max(time.time()+1800,result_quota.get('nextResetAt',0))})+'\n')
    elif result.returncode:
        (state/('hold-'+str(issue)+'.json')).write_text(json.dumps({'issue':issue,'reason':'tick_failed; retain checkpoint for review','at':time.time()})+'\n')
    else:
        (state/('hold-'+str(issue)+'.json')).write_text(json.dumps({'issue':issue,'reason':'tick_completed; inspect PR/checkpoint before rerunning','at':time.time()})+'\n')
    print(result.stdout[-4000:],flush=True)
    sys.exit(result.returncode)
