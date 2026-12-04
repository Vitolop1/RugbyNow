// Prompt: prompts/simplicity.prompt.md

export const COLLAPSED_KEY='rn:collapsed-competitions:v1';
export function competitionDisclosureKey(slug:string|undefined,name:string,season?:string,discipline?:string){
 const identity=slug||["source",name];
 return JSON.stringify(discipline?[identity,season||'',discipline]:[identity,season||'']);
}
export function parseCollapsed(value:unknown):string[]{
 if(!Array.isArray(value))return [];
 return [...new Set(value.filter((v):v is string=>typeof v==='string'&&v.length<=500&&validKey(v)))].slice(-500);
}
function validKey(value:string){
 try{
  const key:unknown=JSON.parse(value);
  if(!Array.isArray(key)||!(key.length===2||(key.length===3&&['rugby-union','rugby-sevens','rugby-league'].includes(key[2])))||typeof key[1]!=='string')return false;
  const identity:unknown=key[0];
  if(typeof identity==='string')return identity.length>0;
  return Array.isArray(identity)&&identity.length===2&&identity[0]==='source'&&typeof identity[1]==='string'&&identity[1].length>0;
 }catch{return false;}
}
export function setCompetitionCollapsed(current:unknown,key:string,collapsed:boolean){const next=parseCollapsed(current).filter(v=>v!==key);if(collapsed)next.push(key);return parseCollapsed(next);}
