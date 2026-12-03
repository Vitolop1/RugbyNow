"use client";
// Prompt: prompts/news-editorial.prompt.md

import{useEffect,useRef,useState}from'react';
import type{Lang}from'@/lib/usePrefs';
import{TRANSLATION_KEY,translationKey,parseTranslationCache,cacheTranslation}from'@/lib/newsTranslation';
import s from'./news.module.css';
type LocalTranslator={translate:(text:string)=>Promise<string>;destroy:()=>void};
type TranslatorAPI={availability:(options:{sourceLanguage:string;targetLanguage:string})=>Promise<string>;create:(options:{sourceLanguage:string;targetLanguage:string})=>Promise<LocalTranslator>};
const copy={es:{translate:'Traducir titular',original:'Ver original',automatic:'Traducción automática',busy:'Traduciendo en tu dispositivo…',error:'Traducción no disponible. Se conserva el original.'},en:{translate:'Translate headline',original:'Show original',automatic:'Automatic translation',busy:'Translating on your device…',error:'Translation unavailable. Original retained.'},fr:{translate:'Traduire le titre',original:'Voir l’original',automatic:'Traduction automatique',busy:'Traduction sur votre appareil…',error:'Traduction indisponible. Original conservé.'},it:{translate:'Traduci il titolo',original:'Mostra originale',automatic:'Traduzione automatica',busy:'Traduzione sul dispositivo…',error:'Traduzione non disponibile. Originale conservato.'}};
export function useHeadlineTranslation(href:string,title:string,sourceLanguage:string,targetLanguage:Lang){
 const key=translationKey(href,title,sourceLanguage,targetLanguage),c=copy[targetLanguage];const [supported,setSupported]=useState(false),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false),[result,setResult]=useState<{key:string;text:string}|null>(null);const generation=useRef(0);
 useEffect(()=>{setSupported('Translator'in globalThis);generation.current++;setBusy(false);setFailed(false);return()=>{generation.current++;};},[key]);
 const translated=result?.key===key?result.text:null;
 const translate=async()=>{const id=++generation.current;setBusy(true);setFailed(false);let translator:LocalTranslator|undefined;try{
  let cache:Record<string,string>=Object.create(null);try{cache=parseTranslationCache(JSON.parse(localStorage.getItem(TRANSLATION_KEY)||'null'));}catch{}
  let text=cache[key];if(!text){const api=(globalThis as unknown as{Translator?:TranslatorAPI}).Translator;if(!api||await api.availability({sourceLanguage,targetLanguage})==='unavailable')throw Error('Unavailable');if(generation.current!==id)return;translator=await api.create({sourceLanguage,targetLanguage});text=(await translator.translate(title)).trim();if(!text||text.length>4000)throw Error('Invalid translation');try{localStorage.setItem(TRANSLATION_KEY,JSON.stringify(cacheTranslation(cache,key,text)));}catch{}}
  if(generation.current===id)setResult({key,text});
 }catch{if(generation.current===id){setResult(null);setFailed(true);}}finally{try{translator?.destroy();}catch{}if(generation.current===id)setBusy(false);}};
 const controls=sourceLanguage!==targetLanguage&&(supported||translated)?<div className={s.translation} data-headline-translation>{translated?<><span>{c.automatic} · {targetLanguage.toUpperCase()}</span><button type="button" onClick={()=>{generation.current++;setResult(null);setBusy(false);}}>{c.original}</button><details><summary>{sourceLanguage.toUpperCase()} · {c.original}</summary><p lang={sourceLanguage}>{title}</p></details></>:<button type="button" disabled={busy} onClick={()=>void translate()}>{busy?c.busy:c.translate}</button>}{failed&&<p role="status">{c.error}</p>}</div>:null;
 return {text:translated||title,language:translated?targetLanguage:sourceLanguage,controls};
}
