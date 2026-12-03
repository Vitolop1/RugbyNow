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
