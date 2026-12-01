import math, unittest
from quota_policy import evaluate
class Policy(unittest.TestCase):
    def result(self,used=10,has=False,balance='0',unlimited=False):
        return {'rateLimits':{'credits':{'hasCredits':has,'balance':balance,'unlimited':unlimited},'primary':{'usedPercent':used,'resetsAt':2000000000}}}
    def test_finite_grid(self):
        for used in [0,50,94,95,99,100]:
            for has in [False,True,None]:
                for balance in ['0','2',None]:
                    for unlimited in [False,True,None]:
                        self.assertEqual(evaluate(self.result(used,has,balance,unlimited))['ok'],used<95 and has is False and balance=='0' and unlimited is False)
    def test_malformed_reset_has_safe_fallback(self):
        for reset in [None,True,'tomorrow',float('nan'),float('inf'),[],{}]:
            data=self.result(); data['rateLimits']['primary']['resetsAt']=reset
            result=evaluate(data)
            self.assertTrue(result['ok'])
            self.assertTrue(math.isfinite(result['nextResetAt']))
            self.assertGreater(result['nextResetAt'],0)
    def test_unknown_denied(self):
        for data in [None,[],{}, {'rateLimitsByLimitId':[]},{'rateLimitsByLimitId':'invalid'},{'rateLimits':[]},{'rateLimits':{}},{'rateLimits':{'credits':{'hasCredits':False,'balance':'0','unlimited':False}}}]: self.assertFalse(evaluate(data)['ok'])
        data=self.result(); data['rateLimits']['secondary']='invalid'; self.assertFalse(evaluate(data)['ok'])
        data=self.result(True); self.assertFalse(evaluate(data)['ok'])
if __name__=='__main__': unittest.main()
