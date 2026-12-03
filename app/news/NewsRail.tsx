"use client";
// Prompt: prompts/news-editorial.prompt.md

import{useEffect,useRef,useState,type ReactNode}from'react';
import type{Lang}from'@/lib/usePrefs';
import s from'./news.module.css';
const copy={es:['Titulares destacados','Noticias anteriores','Noticias siguientes'],en:['Headline selection','Previous stories','Next stories'],fr:['Sélection de titres','Articles précédents','Articles suivants'],it:['Titoli in evidenza','Notizie precedenti','Notizie successive']};
export default function NewsRail({lang,children}:{lang:Lang;children:ReactNode}){const ref=useRef<HTMLDivElement>(null);const[ready,setReady]=useState(false);useEffect(()=>setReady(true),[]);const c=copy[lang];const move=(direction:number)=>{const rail=ref.current;if(rail)rail.scrollBy({left:direction*rail.clientWidth*.85,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});};return <div className={s.railShell}><div className={s.railTools}><span>{c[0]}</span><div><button type="button" disabled={!ready} aria-label={c[1]} onClick={()=>move(-1)}>←</button><button type="button" disabled={!ready} aria-label={c[2]} onClick={()=>move(1)}>→</button></div></div><div ref={ref} className={s.rail} role="region" aria-label={c[0]} tabIndex={0} data-news-rail>{children}</div></div>;}
