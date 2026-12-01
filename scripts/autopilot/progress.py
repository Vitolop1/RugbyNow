#!/usr/bin/python3
"""Read GitHub progress; promote only completed, merged, nonsensitive dependencies."""
import argparse
from datetime import datetime, timezone
import fcntl
import json
import os
from pathlib import Path
import subprocess
from zoneinfo import ZoneInfo

REPO = 'Vitolop1/RugbyNow'

def complete(rid, mapping, issues, merged_closures):
    item = mapping.get(rid)
    if not item:
        return False
    issue = issues.get(item['number'])
    return bool(issue and issue.get('state')=='closed' and issue.get('state_reason')=='completed' and item['number'] in merged_closures)

def can_promote(task,mapping,issues,merged_closures):
    if task.get('approval'):
        return False
    dependencies = list(task.get('needs',[]))
    if task['area'] != 'visual':
        dependencies += ['E01','E02']
    if task['area'] == 'community':
        dependencies += ['M01']
    return all(complete(rid,mapping,issues,merged_closures) for rid in set(dependencies))

def gh(args,payload=None):
    reply = subprocess.run(['gh',*args],input=None if payload is None else json.dumps(payload),text=True,capture_output=True,check=True,timeout=90)
    return json.loads(reply.stdout) if reply.stdout.strip() else None

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--promote',action='store_true')
    args = parser.parse_args()
    root = Path.home()/'rugbynow'
    state = Path.home()/'.local/state/rugbynow-opportunities'
    state.mkdir(parents=True,exist_ok=True,mode=0o700)
    with (state/'progress.lock').open('a') as lock:
        try:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:
            return
        manifest = json.loads((root/'scripts/autopilot/evolution-manifest.json').read_text())
        pages = gh(['api','--paginate','--slurp','repos/'+REPO+'/issues?state=all&per_page=100'])
        rows = [row for page in pages for row in page]
        issues = {row['number']:row for row in rows if not row.get('pull_request')}
        prs = gh(['pr','list','--repo',REPO,'--state','all','--limit','500','--json','number,title,url,state,mergedAt,closingIssuesReferences'])
        merged_closures = {issue['number'] for pr in prs if pr.get('mergedAt') for issue in pr.get('closingIssuesReferences',[])}
        ready_count = sum(row['state']=='open' and any(l['name']=='pdd:autopilot' for l in row.get('labels',[])) for row in issues.values())
        promoted = []
        # Keep at most three opted-in open issues; approval remains the pace gate.
        for task in manifest['tasks']:
            row = issues.get(manifest['issues'][task['id']]['number'])
            names = [l['name'] for l in row.get('labels',[])] if row else []
            if not row or row['state']!='open' or 'pdd:autopilot' in names or 'pdd:working' in names or 'pdd:later' not in names:
                continue
            if not can_promote(task,manifest['issues'],issues,merged_closures) or ready_count >= 3 or len(promoted)>=2:
                continue
            if args.promote:
                gh(['api','--method','POST','repos/'+REPO+'/issues/'+str(row['number'])+'/labels','--input','-'],{'labels':['pdd:autopilot','evolution:now']})
                # Keep deferred history label; it no longer controls execution.
                names += ['pdd:autopilot','evolution:now']
                row['labels'] = [{'name':n} for n in set(names)]
            promoted.append(row['number'])
            ready_count += 1
        now = datetime.now(timezone.utc)
        text = '# RugbyNOW: tablero de progreso\n\nActualizado: '+now.astimezone(ZoneInfo('America/New_York')).strftime('%d/%m/%Y %H:%M %Z')+' · datos de GitHub, sin publicar cambios.\n\nPrioridad: Product Evolution 2.0; observe y aprobación humana antes de main.\n\n| Entrega | Estado | Seguimiento |\n| --- | --- | --- |\n'
        for task in manifest['tasks']:
            item = manifest['issues'][task['id']]
            row = issues.get(item['number'],{})
            names = {l['name'] for l in row.get('labels',[])}
            if complete(task['id'],manifest['issues'],issues,merged_closures):
                status = 'Integrada; alcance verificado en su PR'
            elif 'pdd:working' in names:
                status = 'Autopilot en ejecución'
            elif row.get('state')=='closed':
                status = 'Cerrada sin integración acreditada'
            elif task.get('approval'):
                status = 'Espera autorización de integración sensible'
            elif 'pdd:autopilot' in names:
                status = 'Próxima tarea habilitada'
            else:
                status = 'Retenida por fase/dependencias'
            text += '| '+task['id']+' · '+task['title']+' | '+status+' | [#'+str(item['number'])+']('+item['url']+') |\n'
        text += '\n## Pull Requests abiertos\n\n'
        for pr in prs:
            if pr['state']=='OPEN':
                text += '- [#'+str(pr['number'])+' · '+pr['title']+']('+pr['url']+') — espera revisión/integración humana.\n'
        result = subprocess.run(['pdd','autopilot','status'],cwd=root,text=True,capture_output=True,timeout=60)
        text += '\n## Estado local observado\n\n```text\n'+result.stdout.strip()+'\n```\n'
        text += '\nEl cupo de Codex puede retener revisiones/tareas; no se habilitan créditos extra. El progreso de un PR no equivale a publicación en rugby-now.com.\n'
        (state/'PROGRESS.md').write_text(text)
        shared = Path('/mnt/c/Users/PC/rugbynow/.autopilot-setup')
        if shared.is_dir():
            (shared/'PROGRESS.md').write_text(text)
        print(json.dumps({'updatedAt':now.isoformat(),'openIssues':sum(r['state']=='open' for r in issues.values()),'openPRs':sum(p['state']=='OPEN' for p in prs),'promoted':promoted,'apply':args.promote,'board':str(state/'PROGRESS.md')}))

if __name__ == '__main__':
    main()
