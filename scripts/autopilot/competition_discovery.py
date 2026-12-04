#!/usr/bin/env python3
# Prompt: prompts/autopilot-discovery.prompt.md

"""Audit upcoming verified competitions and bounded public calendar leads."""
import argparse
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
import json
from pathlib import Path
import re
from urllib.parse import quote, urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parent
OFFICIAL_HOSTS = {
    'www.world.rugby', 'www.svns.com', 'www.rugbyeurope.eu', 'www.sudamerica.rugby',
    'rugbyafrica.org', 'www.asiarugby.com', 'oceania.rugby', 'www.americasnorth.rugby',
}
LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/4.0/'
ETIQUETTE = 'https://www.mediawiki.org/wiki/API:Etiquette'
WIKI = 'https://en.wikipedia.org'
MAX_RESPONSE = 512 * 1024
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')
EDITION = re.compile(r'(20\d{2})/(\d{2})')
MONTH = dict(zip('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(), range(1, 13)))


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def fetch_json(url):
    request = Request(url, headers={
        'Accept': 'application/json',
        'User-Agent': 'RugbyNOWCalendarAudit/1.0 (https://github.com/Vitolop1/RugbyNow)',
    })
    with build_opener(NoRedirect()).open(request, timeout=20) as response:
        if response.headers.get_content_type() != 'application/json':
            raise ValueError('Expected JSON response')
        raw = response.read(MAX_RESPONSE + 1)
    if len(raw) > MAX_RESPONSE:
        raise ValueError('Calendar response exceeded size budget')
    return json.loads(raw)


def wiki_title(edition):
    match = EDITION.fullmatch(edition)
    if not match or (int(match[1]) + 1) % 100 != int(match[2]):
        raise ValueError('Invalid MediaWiki SVNS edition')
    return edition.replace('/', '–') + ' SVNS'


def wiki_days(value):
    pattern = r'(\d{1,2})(?: ([A-Z][a-z]{2}))?\s*[–-]\s*(\d{1,2}) ([A-Z][a-z]{2}) (20\d{2})'
    match = re.fullmatch(pattern, value.strip())
    if not match:
        raise ValueError('Unsupported calendar date cell')
    first, first_month, last, last_month, year = match.groups()
    start = date(int(year), MONTH[first_month or last_month], int(first))
    end = date(int(year), MONTH[last_month], int(last))
    if not timedelta(0) <= end - start <= timedelta(days=7):
        raise ValueError('Invalid SVNS event window')
    return start, end


def read_wiki_calendar(payload, edition):
    if payload.get('error', {}).get('code') == 'missingtitle':
        return None, []
    page = payload.get('parse', {})
    revision = page.get('revid')
    if page.get('title') != wiki_title(edition) or type(revision) is not int or revision < 1:
        raise ValueError('MediaWiki title or revision mismatch')
    section = re.search(r'^==\s*Tour venues\s*==\s*$(.*?)(?=^==[^=]|\Z)', page['wikitext'], re.M | re.S)
    table = re.search(r'^\{\|[^\n]*wikitable[^\n]*\n\|\+[^\n]*itinerary[^\n]*\n(.*?)^\|\}',
                      section[1] if section else '', re.M | re.S)
    if not table or not re.search(r'^![^\n]*\bDates\s*$', table[1], re.M):
        raise ValueError('SVNS itinerary table or date column missing')
    rows = re.split(r'^\|-\s*$', table[1], flags=re.M)[1:]
    if not rows or len(rows) > 24:
        raise ValueError('Invalid SVNS itinerary size')
    events = {}
    for row in rows:
        cells = [line[1:].strip() for line in row.strip().splitlines() if line.startswith('|')]
        if len(cells) < 3 or '||' not in cells[1]:
            raise ValueError('Incomplete SVNS itinerary row')
        host = re.match(r'\s*\[\[([^\]|]+)(?:\|([^\]]+))?\]\]', cells[1].split('||', 1)[1])
        if not host or not re.fullmatch(r'\[\[20\d{2} [^\[\]\n]+\]\]', cells[0]):
            raise ValueError('Missing explicit SVNS event or host link')
        city = host[2] or host[1]
        if not re.fullmatch(r"[\w][\w .’'-]{1,59}", city):
            raise ValueError('Unsupported SVNS host name')
        start, end = wiki_days(cells[2].split('|', 1)[-1])
        if city.casefold() in events or start.year not in {int(edition[:4]), int(edition[:4]) + 1}:
            raise ValueError('Duplicate host or edition/date mismatch')
        events[city.casefold()] = {'city': city, 'startsOn': start.isoformat(), 'endsOn': end.isoformat()}
    return revision, list(events.values())


def read_feed(feed, fetch):
    if (feed.get('kind') != 'mediawiki-svns' or feed.get('automatedAllowed') is not True
            or feed.get('license') != 'CC-BY-SA-4.0' or feed.get('terms') != ETIQUETTE):
        raise ValueError('Feed lacks explicit reviewed policy')
    edition = feed['edition']
    title = wiki_title(edition)
    url = WIKI + '/w/api.php?' + urlencode({
        'action': 'parse', 'page': title.replace(' ', '_'), 'prop': 'wikitext|revid',
        'formatversion': 2, 'format': 'json', 'maxlag': 5,
    })
    payload = fetch(url)
    revision, events = read_wiki_calendar(payload, edition)
    if revision is None and feed.get('allowNotPublished') is not True:
        raise ValueError('Expected calendar page is missing')
    article = WIKI + '/wiki/' + quote(title.replace(' ', '_'))
    return {'edition': edition, 'source': article, 'sourceRevision': revision, 'licenseUrl': LICENSE_URL,
            'status': 'read' if revision else 'not-published', 'eventCount': len(events)}, events


def normalize_edition(edition):
    value = edition.strip().replace('–', '/').replace('-', '/')
    match = re.fullmatch(r'(20\d{2})/(20)?(\d{2})', value)
    if match and (int(match[1]) + 1) % 100 == int(match[3]):
        return match[1] + '/' + match[3]
    return value


def index_inventory(inventory, today):
    generated = datetime.fromisoformat(inventory['generatedAt'])
    if generated.tzinfo is None:
        raise ValueError('Inventory timestamp lacks a timezone')
    age = (today - generated.astimezone(timezone.utc).date()).days
    if not -1 <= age <= 14:
        raise ValueError('Inventory timestamp is outside the freshness window')
    for kind in ('competitions', 'seasons', 'matches'):
        rows = inventory[kind]
        if not isinstance(rows, list) or len({r['id'] for r in rows}) != len(rows):
            raise ValueError(f'Duplicate or invalid inventory {kind}')
    if not inventory['competitions'] or not inventory['seasons']:
        raise ValueError('Inventory competitions or seasons are empty; completeness is unknown')
    competitions = {c['slug']: c['id'] for c in inventory['competitions']}
    if len(competitions) != len(inventory['competitions']):
        raise ValueError('Duplicate inventory competition slug')
    competition_ids = set(competitions.values())
    seasons = defaultdict(list)
    for season in inventory['seasons']:
        if season['competition_id'] not in competition_ids:
            raise ValueError('Inventory season without competition')
        seasons[season['competition_id']].append(season)
    season_ids = {season['id'] for season in inventory['seasons']}
    matches = defaultdict(list)
    for fixture in inventory['matches']:
        if fixture['season_id'] not in season_ids:
            raise ValueError('Inventory match without edition')
        matches[fixture['season_id']].append(date.fromisoformat(fixture['match_date']))
    return competitions, seasons, matches


def event_report(event, index, start, end):
    competitions, seasons, matches = index
    slugs = {event['competitionSlug'], *event.get('competitionAliases', [])}
    tracked = slugs & competitions.keys()
    aliases = {normalize_edition(s) for s in [event['season'], *event.get('seasonAliases', [])]}
    candidates = [season for slug in tracked for season in seasons[competitions[slug]]
                  if normalize_edition(season['name']) in aliases]
    values = matches[candidates[0]['id']] if len(candidates) == 1 else []
    count = sum(start <= value <= end for value in values)
    expected = event.get('expectedFixtures')
    if expected is not None and (type(expected) is not int or expected < 1):
        raise ValueError('Expected fixtures must be a positive verified count')
    if not tracked:
        status = 'missing-competition'
    elif not candidates:
        status = 'missing-edition'
    elif len(candidates) > 1:
        status = 'ambiguous-edition'
    elif count != len(values):
        status = 'date-mismatch'
    elif not count:
        status = 'missing-fixtures'
    elif expected and count < expected:
        status = 'incomplete-fixtures'
    else:
        status = 'covered' if expected else 'fixtures-present-count-unverified'
    return {**event, 'status': status, 'fixtureCount': count, 'editionFixtureCount': len(values),
            'firstFixtureOn': min(values).isoformat() if values else None,
            'lastFixtureOn': max(values).isoformat() if values else None}


def audit(catalog, inventory, today, *, offline=False, fetch=fetch_json):
    events = catalog['events']
    if not isinstance(events, list) or not events:
        raise ValueError('Reviewed catalog is empty or invalid')
    index = index_inventory(inventory, today)
    reviewed = {}
    reports = []
    event_ids = set()
    canonical_editions = set()
    for event in events:
        source = urlsplit(event['source'])
        if (source.scheme != 'https' or source.netloc not in OFFICIAL_HOSTS
                or not SLUG.fullmatch(event['competitionSlug']) or not SLUG.fullmatch(event['id'])
                or event['id'] in event_ids):
            raise ValueError('Reviewed event identity or official source is invalid')
        event_ids.add(event['id'])
        identities = {(slug, normalize_edition(event['season'])) for slug in
                      [event['competitionSlug'], *event.get('competitionAliases', [])]}
        if canonical_editions & identities:
            raise ValueError('Reviewed catalog contains duplicate canonical competition edition')
        canonical_editions.update(identities)
        start, end = date.fromisoformat(event['startsOn']), date.fromisoformat(event['endsOn'])
        if end < start:
            raise ValueError('Reviewed event end precedes the start')
        key = (normalize_edition(event['season']), event['city'].casefold())
        if key in reviewed:
            raise ValueError('Reviewed catalog contains duplicate edition and host')
        reviewed[key] = event
        if end >= today and start <= today + timedelta(days=120):
            reports.append(event_report(event, index, start, end))
    observations, sources, errors = [], [], []
    for feed in ([] if offline else catalog.get('feeds', [])):
        try:
            meta, learned = read_feed(feed, fetch)
            sources.append(meta)
        except (KeyError, TypeError, ValueError, OSError) as error:
            errors.append({'edition': feed.get('edition'), 'error': str(error)[:400]})
            continue
        hosts = {event['city'].casefold() for event in learned}
        for row in learned:
            known = reviewed.get((meta['edition'], row['city'].casefold()))
            date_changed = known and any(known[field] != row[field] for field in ('startsOn', 'endsOn'))
            if (date_changed or not known) and date.fromisoformat(row['endsOn']) >= today:
                status = 'reported-date-change' if known else 'reported-new-host'
                observations.append({**row, **meta, 'status': status, 'verifiedEventId': known['id'] if known else None})
        if learned:
            for (edition, city), known in reviewed.items():
                if edition == meta['edition'] and city not in hosts and date.fromisoformat(known['endsOn']) >= today:
                    observations.append({**meta, 'status': 'reported-missing-host', 'city': known['city'],
                                         'verifiedEventId': known['id']})
    return {'ok': not errors, 'date': today.isoformat(), 'inventoryGeneratedAt': inventory['generatedAt'],
            'events': sorted(reports, key=lambda event: (event['startsOn'], event['id'])),
            'observations': [] if errors else observations, 'sources': sources, 'errors': errors}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--catalog', type=Path, default=ROOT / 'competition-catalog.json')
    parser.add_argument('--inventory', type=Path, default=ROOT.parents[1] / 'data/supabase-snapshot.json')
    parser.add_argument('--today', type=date.fromisoformat, default=datetime.now(timezone.utc).date())
    parser.add_argument('--offline', action='store_true', help='Use only the versioned, manually verified catalog.')
    args = parser.parse_args()
    try:
        report = audit(json.loads(args.catalog.read_text()), json.loads(args.inventory.read_text()),
                       args.today, offline=args.offline)
    except (KeyError, TypeError, ValueError, OSError) as error:
        report = {'ok': False, 'events': [], 'observations': [], 'errors': [str(error)[:400]]}
    print(json.dumps(report, indent=2, ensure_ascii=False))
    return 0 if report['ok'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
