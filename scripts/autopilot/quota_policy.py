"""Subscription-only preflight; does not start a model turn or print secrets."""
import json, math, os, queue, subprocess, threading, time
from pathlib import Path

def evaluate(reply, threshold=95):
    denied={'ok':False,'reason':'included_quota_unknown','retryAt':time.time()+1800}
    if not isinstance(reply,dict): return denied
    buckets = reply.get('rateLimitsByLimitId') or {'codex':reply.get('rateLimits',{})}
    if not isinstance(buckets,dict): return denied
    bucket = buckets.get('codex',{})
    if not isinstance(bucket,dict): return denied
    credits = bucket.get('credits',reply.get('credits'))
    if not isinstance(credits,dict) or credits.get('hasCredits') is not False or credits.get('unlimited') is not False:
        return {'ok':False,'reason':'credit_status_unavailable_or_enabled','retryAt':time.time()+1800}
    try:
        if isinstance(credits.get('balance'),bool): raise ValueError()
        if float(credits.get('balance','invalid')) != 0: raise ValueError()
    except (ValueError,TypeError):
        return {'ok':False,'reason':'nonzero_or_unknown_credit_balance','retryAt':time.time()+1800}
    if any(bucket.get(k) is not None and not isinstance(bucket[k],dict) for k in ['primary','secondary']): return denied
    windows=[bucket[k] for k in ['primary','secondary'] if isinstance(bucket.get(k),dict)]
    if not windows or any(isinstance(w.get('usedPercent'),bool) or not isinstance(w.get('usedPercent'),(float,int)) or not 0<=w['usedPercent']<=100 for w in windows):
        return {'ok':False,'reason':'included_quota_unknown','retryAt':time.time()+1800}
    blocked=[w for w in windows if w['usedPercent']>=threshold]
    reached=bucket.get('spendControlReached') or reply.get('spendControlReached') or bucket.get('rateLimitReachedType')
    if blocked or reached:
        resets=[w.get('resetsAt',0) for w in blocked if isinstance(w.get('resetsAt'),(int,float)) and not isinstance(w.get('resetsAt'),bool)]
        return {'ok':False,'reason':'included_quota_exhausted','retryAt':max([time.time()+300,*resets])}
    reset=bucket.get('primary',{}).get('resetsAt',time.time()+1800) if isinstance(bucket.get('primary'),dict) else time.time()+1800
    if isinstance(reset,bool) or not isinstance(reset,(int,float)) or not math.isfinite(reset): reset=time.time()+1800
    return {'ok':True,'reason':'included_quota_available','usedPercent':max(w['usedPercent'] for w in windows),'nextResetAt':reset}

def raw_probe():
    native=Path.home()/'.local/bin/codex'
    env=dict(os.environ,PATH=str(Path.home()/'.local/bin')+':'+os.environ.get('PATH',''))
    child=subprocess.Popen([str(native),'app-server','--listen','stdio://'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,env=env)
    messages=queue.Queue()
    threading.Thread(target=lambda:[messages.put(line) for line in child.stdout],daemon=True).start()
    def send(row): child.stdin.write(json.dumps(row)+'\n'); child.stdin.flush()
    try:
        send({'id':1,'method':'initialize','params':{'clientInfo':{'name':'rugbynow_quota','title':'RugbyNOW quota','version':'1'}}})
        deadline=time.monotonic()+15
        while time.monotonic()<deadline:
            row=json.loads(messages.get(timeout=max(.1,deadline-time.monotonic())))
            if row.get('id')==1:
                if row.get('error'): break
                send({'method':'initialized'}); send({'id':2,'method':'account/rateLimits/read'})
            if row.get('id')==2:
                if row.get('error'): break
                return evaluate(row.get('result',{}))
    except (queue.Empty,ValueError,BrokenPipeError): pass
    finally:
        child.terminate()
        try: child.wait(timeout=2)
        except subprocess.TimeoutExpired: child.kill(); child.wait()
    return {'ok':False,'reason':'quota_probe_unavailable','retryAt':time.time()+1800}

def probe():
    try: return raw_probe()
    except Exception: return {'ok':False,'reason':'quota_probe_unavailable','retryAt':time.time()+1800}

if __name__=='__main__': print(json.dumps(probe()))
