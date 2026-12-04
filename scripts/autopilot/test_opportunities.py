import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch
import tempfile, io, json
from contextlib import redirect_stdout

spec = importlib.util.spec_from_file_location('opportunities',Path(__file__).with_name('opportunities.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class DiscoveryGuards(unittest.TestCase):
    def candidate(self):
        return {'title':'Revisar errores al cargar noticias','summary':'Dos observaciones reproducibles de un fallo al cargar noticias.','fingerprint':'news-load-evidence','priority':'P0','kind':'bug','safeForAutopilot':True,'evidence':[{'url':'https://rugby-now.com/news','observation':'Respuesta 503 repetida en dos observaciones fechadas.'}],'acceptanceCriteria':['La página conserva el contenido disponible.','Los errores de red tienen un estado diferenciado.']}

    def test_failed_calendar_suppresses_proposals_and_all_writes(self):
        with tempfile.TemporaryDirectory() as folder:
            home = Path(folder)
            with patch.object(module.Path, 'home', return_value=home), patch('sys.argv', ['opportunities.py', '--apply', '--repo-root', folder]), patch.object(module, 'list_records', return_value=[]), patch.object(module, 'probe', side_effect=lambda url: {'url': url, 'status': 503}), patch.object(module, 'read_calendar', return_value={'ok': False, 'events': [], 'observations': [], 'errors': ['incomplete source']}), patch.object(module, 'gh') as writer, patch.object(module, 'promote_events') as promote, redirect_stdout(io.StringIO()) as output:
                self.assertEqual(module.main(), 1)
                report = json.loads(output.getvalue())
                self.assertEqual(report['proposals'], [])
                self.assertEqual(report['created'], [])
                writer.assert_not_called()
                promote.assert_not_called()

    def test_exact_fingerprint_closed_work_is_not_reopened(self):
        self.assertTrue(module.duplicate(self.candidate(),[{'title':'Otro título','body':'<!-- rugbynow:opportunity:news-load-evidence -->','state':'closed'}]))

    def test_similar_open_work_is_not_duplicated(self):
        c = self.candidate()
        self.assertTrue(module.duplicate(c,[{'title':c['title'],'body':c['summary']}]))
        self.assertFalse(module.duplicate(c,[{'title':'Escudos de equipos franceses','body':'Comprobar SVG e identidad del club exacto.'}]))

    def test_cloud_cap_counts_closed_issues_and_utc_history(self):
        day = '2026-12-04'
        body = '<!-- rugbynow:opportunity:competition-gap-known -->'
        existing = [
            {'body': body, 'state': 'closed', 'created_at': day + 'T00:05:00Z'},
            {'body': body, 'state': 'open', 'created_at': '2026-12-03T23:55:00Z'},
            {'body': body, 'created_at': day + 'T19:05:00Z', 'pull_request': {'url': 'ignored'}},
            {'body': 'Manual issue', 'created_at': day + 'T19:15:00Z'},
        ]
        self.assertEqual(module.published_today(existing, day), 1)
        candidates = [
            {**self.candidate(), 'fingerprint': 'competition-gap-known'},
            {**self.candidate(), 'fingerprint': 'competition-gap-next'},
            {**self.candidate(), 'fingerprint': 'competition-gap-later'},
        ]
        picked = module.plan_candidates(candidates, existing, {'https://rugby-now.com/news'},
                                        module.published_today(existing, day))
        self.assertEqual([row['fingerprint'] for row in picked], ['competition-gap-next'])

    def test_research_attempt_is_weekly_even_when_it_failed(self):
        week = 7 * 86400
        self.assertTrue(module.research_due({}, 20 * week))
        self.assertFalse(module.research_due({'lastInspectionAt': 15 * week,
                                             'lastInspectionAttemptAt': 20 * week}, 21 * week - 1))
        self.assertTrue(module.research_due({'lastInspectionAttemptAt': 20 * week}, 21 * week))

    def test_unobserved_sources_and_secret_like_values_are_rejected(self):
        allowed = {'https://rugby-now.com/news'}
        self.assertTrue(module.validate(self.candidate(),allowed))
        c = self.candidate()
        c['evidence'][0]['url'] = 'https://unobserved.invalid/'
        self.assertFalse(module.validate(c,allowed))
        c = self.candidate()
        c['summary'] = 'api_key=definitely-not-a-real-secret'
        self.assertFalse(module.validate(c,allowed))

    def test_finite_grid_rejects_invalid_priority_and_path_fingerprints(self):
        for priority in ['P0','P1','P2','P3','',None,0]:
            for fingerprint in ['news-load-evidence','../escape','x','bad marker -->']:
                c = self.candidate()
                c.update(priority=priority,fingerprint=fingerprint)
                expected = priority in ['P0','P1','P2'] and fingerprint == 'news-load-evidence'
                self.assertEqual(module.validate(c,{'https://rugby-now.com/news'}),expected)

    def test_batch_fingerprints_and_daily_cap(self):
        c = self.candidate()
        allowed = {'https://rugby-now.com/news'}
        self.assertEqual(len(module.plan_candidates([c,c],[],allowed,0)),1)
        for spent in range(5):
            result = module.plan_candidates([c],[],allowed,spent)
            self.assertEqual(len(result),int(spent < 2))
        self.assertEqual(module.plan_candidates([c],[{'body':'<!-- rugbynow:opportunity:news-load-evidence -->'}],allowed,0),[])

    def test_all_token_shapes_are_rejected(self):
        for synthetic in ['github_pat_'+'A'*48,'sk-proj-'+'A'*48,'sk-svcacct-'+'A'*48]:
            c = self.candidate()
            c['summary'] = 'Ejemplo sintético sin credencial real: '+synthetic
            self.assertFalse(module.validate(c,{'https://rugby-now.com/news'}))

    def test_sensitive_work_in_criteria_or_evidence_is_not_opted_in(self):
        c = self.candidate()
        c['acceptanceCriteria'][0] = 'Configurar credenciales nuevas para el servicio.'
        self.assertFalse(module.autopilot_safe(c))
        c = self.candidate()
        c['evidence'][0]['observation'] = 'La migración requiere acceso privado al origen.'
        self.assertFalse(module.autopilot_safe(c))
        self.assertTrue(module.autopilot_safe(self.candidate()))

    def test_visual_first_allows_real_urgent_bugs_but_defers_metadata(self):
        c = self.candidate()
        self.assertTrue(module.current_phase_ready(c))
        c.update(priority='P2',title='Añadir una descripción SEO de TV',summary='Actualizar metadatos de la guía de transmisiones.')
        self.assertFalse(module.current_phase_ready(c))
        c.update(title='Modernizar la portada móvil',summary='Mejorar la jerarquía visual y los controles.')
        self.assertTrue(module.current_phase_ready(c))
        c['acceptanceCriteria'][0] = 'Contratar un servicio antes de rediseñar la portada.'
        self.assertFalse(module.current_phase_ready(c))

    def test_opportunity_opt_in_respects_existing_three_issue_queue(self):
        for count in range(6):
            records = [{'state':'open','labels':[{'name':'pdd:autopilot'}]} for _ in range(count)]
            records += [{'state':'closed','labels':[{'name':'pdd:autopilot'}]},{'state':'open','pull_request':{},'labels':[]}]
            self.assertEqual(module.ready_slots(records),max(0,3-count))

if __name__ == '__main__':
    unittest.main()
