// Prompt: prompts/news-editorial.prompt.md

export const TRANSLATION_KEY='rn:news-translations:v1';
export function translationKey(href:string,title:string,source:string,target:string){return JSON.stringify([href,title,source,target]);}
export function parseTranslationCache(value:unknown):Record<string,string>{
 const result:Record<string,string>=Object.create(null);if(!value||typeof value!=='object'||Array.isArray(value))return result;
 for(const [key,text]of Object.entries(value).slice(-150)){
  if(key.length>6000||typeof text!=='string'||!text.trim()||text.length>4000)continue;
  try{const tuple:unknown=JSON.parse(key);if(!Array.isArray(tuple)||tuple.length!==4||!tuple.every(x=>typeof x==='string')||!/^https:\/\//.test(tuple[0])||!tuple[1]||!['es','en','fr','it'].includes(tuple[2])||!['es','en','fr','it'].includes(tuple[3])||tuple[2]===tuple[3])continue;result[key]=text.trim();}catch{}
 }
 return result;
}
export function cacheTranslation(cache:unknown,key:string,text:string){return parseTranslationCache({...parseTranslationCache(cache),[key]:text});}

export type LocalTranslationSession={translate:(text:string)=>Promise<string>;destroy:()=>void};
export type TranslationEngine={availability:(options:{sourceLanguage:string;targetLanguage:string})=>Promise<string>;create:(options:{sourceLanguage:string;targetLanguage:string})=>Promise<LocalTranslationSession>};
export type TranslationBudget={availability:number;creation:number;translation:number};
const TRANSLATION_BUDGET:TranslationBudget={availability:5000,creation:45000,translation:15000};
async function deadline<T>(pending:Promise<T>,milliseconds:number):Promise<T>{
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{return await Promise.race([pending,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Local translation deadline exceeded')),milliseconds);})]);}
 finally{if(timer!==undefined)clearTimeout(timer);}
}
export async function translateOnDevice(engine:TranslationEngine,title:string,sourceLanguage:string,targetLanguage:string,isCurrent:()=>boolean=()=>true,budget:TranslationBudget=TRANSLATION_BUDGET):Promise<string>{
 const pair={sourceLanguage,targetLanguage};const availability=await deadline(engine.availability(pair),budget.availability);
 if(!['available','downloadable','downloading'].includes(availability)||!isCurrent())throw new Error('Local translation unavailable');
 let session:LocalTranslationSession|undefined,finished=false;
 try{
  const pending=engine.create(pair).then(created=>{if(finished||!isCurrent()){try{created.destroy();}catch{}throw new Error('Obsolete translation');}session=created;return created;});
  session=await deadline(pending,budget.creation);
  const text=(await deadline(session.translate(title),budget.translation)).trim();
  if(!isCurrent()||!text||text.length>4000)throw new Error('Invalid or obsolete translation');
  return text;
 }finally{finished=true;try{session?.destroy();}catch{}}
}
