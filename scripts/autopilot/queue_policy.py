# Prompt: prompts/autopilot-discovery.prompt.md

"""Deterministic issue selection and bounded retry policy."""
from datetime import date
import hashlib
import re
from competition_discovery import normalize_edition

HUMAN_LABELS = {'pdd:external', 'pdd:approval', 'pdd:needs-decision'}
EVENT_MARKER = re.compile(r'^<!-- rugbynow:event-start:(\d{4}-\d{2}-\d{2}) -->$', re.M)
GAP_MARKER = re.compile(r'^<!-- rugbynow:opportunity:(competition-gap-[a-z0-9-]+) -->$', re.M)
PRIORITIES = {'priority:p0': 0, 'priority:p1': 2, 'priority:p2': 3}


def labels_of(issue):
    return {label['name'].lower() for label in issue.get('labels', [])}


def event_fingerprint(event):
    identity = '|'.join([event['competitionSlug'], normalize_edition(event['season']),
                         event.get('discipline', 'unknown'), ','.join(sorted(event.get('genders', [])))])
    return 'competition-gap-' + hashlib.sha256(identity.encode()).hexdigest()[:20]


def verified_event_start(issue, events):
    body = issue.get('body') or ''
    author = (issue.get('author') or issue.get('user') or {}).get('login')
    fingerprint = GAP_MARKER.search(body)
    marker = EVENT_MARKER.search(body)
    if ('pdd:opportunity' not in labels_of(issue) or not fingerprint or not marker
            or author not in {'Vitolop1', 'github-actions[bot]'}):
        return None
    event = events.get(fingerprint[1])
    if not event or marker[1] != event['startsOn'] or f"({event['source']})" not in body:
        return None
    if issue.get('title') != f"[P1][Oportunidad] Verificar cobertura de {event['name']} {event['season']}":
        return None
    return date.fromisoformat(marker[1])


def issue_rank(issue, today, events):
    labels = labels_of(issue)
    number = issue['number']
    if 'priority:p0' in labels:
        return (0, 0, number)
    event_start = verified_event_start(issue, events)
    if event_start:
        distance = (event_start - today).days
        if 0 <= distance <= 14:
            return (1, distance, number)
    priority = min((PRIORITIES[label] for label in labels & PRIORITIES.keys()), default=4)
    return (priority, 0 if 'evolution:now' in labels else 1, number)


def select_issue(issues, covered, holds, blocked, recoverable, today, now, verified_events=None):
    eligible = []
    reasons = {}
    for issue in issues:
        number = issue['number']
        labels = labels_of(issue)
        hold = holds.get(number)
        if number in covered:
            reasons[number] = 'covered-by-open-pr'
        elif labels & HUMAN_LABELS:
            reasons[number] = 'human-review-label'
        elif number in blocked:
            reasons[number] = 'open-dependency'
        elif hold is not None and ('retryAt' not in hold or hold['retryAt'] > now):
            reasons[number] = hold['reason']
        elif 'pdd:working' in labels and number not in recoverable:
            reasons[number] = 'working-without-verified-local-resume'
        else:
            eligible.append(issue)
    selected = min(eligible, key=lambda issue: issue_rank(issue, today, verified_events or {}), default=None)
    return (selected['number'] if selected else None), reasons


def outcome_hold(reply, exit_code, now, previous):
    """A successful PDD process can still have skipped or parked the issue."""
    status = reply.get('status')
    reason = reply.get('reason')
    if exit_code == 0 and status == 'skipped':
        if reason in {'blocked-by', 'bundled-child', 'local-lock-busy'}:
            return {'reason': reason, 'retryAt': now + 3600, 'attempts': None}
        if reason == 'claim-not-acquired' and reply.get('claimReason') in {'already-claimed', 'lost-race'}:
            return {'reason': 'working-lease-not-ready', 'retryAt': now + 3600, 'attempts': None}
    if exit_code == 0 and status == 'parked':
        attempts = (previous.get('attempts') or 0) + 1
        if attempts <= 3:
            return {'reason': 'provider-outage', 'retryAt': now + 1800 * 2**(attempts - 1), 'attempts': attempts}
        return {'reason': 'review:transient-retry-limit'}
    if status == 'idle':
        return {'reason': 'issue-no-longer-available', 'retryAt': now + 3600, 'attempts': None}
    reason = status or reply.get('error') or ('tick-failed' if exit_code else 'unknown-receipt')
    return {'reason': f'review:{reason}'}
