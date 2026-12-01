import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('progress',Path(__file__).with_name('progress.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class QueuePromotion(unittest.TestCase):
    def test_finite_grid_requires_completed_and_merged_and_no_sensitive_approval(self):
        mapping = {'E01':{'number':1},'E02':{'number':2},'M01':{'number':3}}
        for state in ['open','closed']:
            for reason in ['completed','not_planned',None]:
                for merged in [False,True]:
                    for sensitive in [False,True]:
                        issues = {i:{'number':i,'state':state,'state_reason':reason} for i in [1,2,3]}
                        closures = {1,2,3} if merged else set()
                        for area in ['visual','match-center','community','content','growth']:
                            task = {'area':area,'approval':sensitive,'needs':['E01']}
                            expected = state=='closed' and reason=='completed' and merged and not sensitive
                            self.assertEqual(module.can_promote(task,mapping,issues,closures),expected)

    def test_missing_parent_and_unmerged_closure_never_promote(self):
        self.assertFalse(module.can_promote({'area':'visual','needs':['missing']},{},{},set()))
        self.assertFalse(module.complete('E01',{'E01':{'number':1}},{1:{'state':'closed','state_reason':'completed'}},set()))

if __name__ == '__main__':
    unittest.main()
