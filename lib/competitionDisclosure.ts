// Prompt: prompts/simplicity.prompt.md

export const COLLAPSED_KEY='rn:collapsed-competitions:v1';
export function competitionDisclosureKey(slug:string|undefined,name:string,season?:string,discipline?:string){return JSON.stringify(discipline?[slug||name,season||'',discipline]:[slug||name,season||'']);}
export function parseCollapsed(value:unknown):string[]{
 if(!Array.isArray(value))return [];
 return [...new Set(value.filter((v):v is string=>typeof v==='string'&&v.length<=500&&validKey(v)))].slice(-500);
}
function validKey(value:string){try{const v:unknown=JSON.parse(value);return Array.isArray(v)&&(v.length===2||(v.length===3&&['rugby-union','rugby-sevens','rugby-league'].includes(v[2])))&&v.every(x=>typeof x==='string')&&v[0].length>0;}catch{return false;}}
export function setCompetitionCollapsed(current:unknown,key:string,collapsed:boolean){const next=parseCollapsed(current).filter(v=>v!==key);if(collapsed)next.push(key);return parseCollapsed(next);}
