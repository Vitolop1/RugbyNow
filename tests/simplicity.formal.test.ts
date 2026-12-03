import test from'node:test';import assert from'node:assert/strict';
import{competitionDisclosureKey,parseCollapsed,setCompetitionCollapsed}from'../lib/competitionDisclosure';
import{translationKey,parseTranslationCache,cacheTranslation}from'../lib/newsTranslation';
test('competition identities preserve exact edition, storage is bounded and does not mutate unrelated preferences',()=>{
 const inputs=[null,{},'bad',false,0,[],['not-json'],['["",""]']];for(const value of inputs)assert.deepEqual(parseCollapsed(value),[]);
 const keys:string[]=[];for(const slug of['fr-pro-d2','sic-casi','a|b','a'])for(const season of['2026','2027','b|2026',''])keys.push(competitionDisclosureKey(slug,'source name',season));assert.equal(new Set(keys).size,keys.length);
 for(const key of keys)for(const initial of[[],keys.slice(0,5),keys]){const snapshot:string[]=[...initial],closed=setCompetitionCollapsed(initial,key,true);assert.ok(closed.includes(key));assert.deepEqual(initial,snapshot);assert.deepEqual(setCompetitionCollapsed(closed,key,false),snapshot.filter(k=>k!==key));}
 const many=Array.from({length:700},(_,i)=>competitionDisclosureKey('test-'+i,'','2026'));assert.equal(parseCollapsed(many).length,500);assert.ok(!parseCollapsed(many).includes(many[0]));
});
test('translation cache is bound to source, exact original and language pair, rejects corrupt entries and remains bounded',()=>{
 const keys:string[]=[];for(const href of['https://example.test/a','https://example.test/b'])for(const title of['Finale','Finale | 2'])for(const source of['es','en','fr','it'])for(const target of['es','en','fr','it'])if(source!==target)keys.push(translationKey(href,title,source,target));assert.equal(new Set(keys).size,keys.length);
 for(const input of[null,[],true,5,'bad',{__proto__:'bad'},{bad:'title'}, {[keys[0]]:4},{[keys[0]]:''},{[keys[0]]:' '.repeat(10)},{[keys[0]]:'x'.repeat(4001)}])assert.equal(Object.keys(parseTranslationCache(input)).length,0);
 for(const key of keys){const original:Record<string,string>={[keys[0]]:'primero'};const copy:string=JSON.stringify(original);const next=cacheTranslation(original,key,'  translated  ');assert.equal(next[key],'translated');assert.equal(JSON.stringify(original),copy);assert.equal(Object.getPrototypeOf(next),null);}
 const many=Object.fromEntries(Array.from({length:200},(_,i)=>[translationKey('https://example.test/'+i,'title','fr','es'),'translated']));assert.equal(Object.keys(parseTranslationCache(many)).length,150);assert.equal(parseTranslationCache({[translationKey('https://example.test','title','fr','fr')]:'same'} )[translationKey('https://example.test','title','fr','fr')],undefined);
});
