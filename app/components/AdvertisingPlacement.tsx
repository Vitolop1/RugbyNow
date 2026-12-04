"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {usePrefs} from "@/lib/usePrefs";
import {AD_PUBLISHER,AD_UNITS,getAdDeliveryStatus} from "@/lib/advertising";
import {trackProductEvent} from "@/lib/analytics";
import {initialAdLifecycle,isAdPlacementHidden,transitionAdLifecycle,type AdLifecycleEvent} from "@/lib/advertisingLifecycle";

const words={es:{ad:"Publicidad",contact:"Publicidad y patrocinios"},en:{ad:"Advertisement",contact:"Advertising & sponsorships"},fr:{ad:"Publicité",contact:"Publicité et partenariats"},it:{ad:"Pubblicità",contact:"Pubblicità e sponsorizzazioni"}};

export default function AdvertisingPlacement({placement}:{placement:"rail"|"leaderboard"}){
  const siteStatus = getAdDeliveryStatus();
  const {lang}=usePrefs();const c=words[lang];const node=useRef<HTMLModElement>(null);
  const lifecycle=useRef(initialAdLifecycle());const [status,setStatus]=useState(()=>initialAdLifecycle().delivery);
  const requestedAt=useRef<number|null>(null);
  const slot=AD_UNITS[placement];
  useEffect(()=>{
    const ad=node.current;if(siteStatus!=="ready"||!ad)return;
    const apply=(event:AdLifecycleEvent)=>{lifecycle.current=transitionAdLifecycle(lifecycle.current,event);setStatus(lifecycle.current.delivery);};
    if(!/^\d+$/.test(slot)||/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){apply({type:"unavailable"});return;}
    let timeout:number|undefined;
    const watchDeadline=()=>{if(lifecycle.current.delivery==="requested"&&requestedAt.current!==null)timeout=window.setTimeout(()=>apply({type:"timeout"}),Math.max(0,requestedAt.current+12000-Date.now()));};
    const report=()=>{apply({type:"status",value:ad.getAttribute("data-ad-status")});if(lifecycle.current.delivery!=="requested")window.clearTimeout(timeout);};
    const mutation=new MutationObserver(report);mutation.observe(ad,{attributes:true,attributeFilter:["data-ad-status"]});
    const request=()=>{
      const next=transitionAdLifecycle(lifecycle.current,{type:"request",visible:ad.getClientRects().length>0,width:ad.getBoundingClientRect().width});
      if(lifecycle.current.requested||!next.requested)return;
      lifecycle.current=next;setStatus(next.delivery);
      requestedAt.current=Date.now();
      try{(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch{apply({type:"error"});return;}
      watchDeadline();
    };
    const visibility=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))request();},{rootMargin:"100px"});visibility.observe(ad);
    const resize=new ResizeObserver(()=>{const box=ad.getBoundingClientRect();if(box.bottom>0&&box.top<innerHeight+100)request();});resize.observe(ad);
    if(lifecycle.current.requested){report();watchDeadline();}
    return()=>{window.clearTimeout(timeout);mutation.disconnect();visibility.disconnect();resize.disconnect();};
  },[slot,siteStatus]);
  if (siteStatus !== "ready") return <span className="rn-ad-placement" hidden data-ad-placement={placement} data-delivery={siteStatus}/>;

  return <section className={`rn-ad-placement rn-ad-${placement}`} data-ad-placement={placement} hidden={isAdPlacementHidden(status)} aria-label={c.ad}>
    <div className="rn-ad-label">{c.ad}</div>
    <div className="rn-ad-inventory" data-delivery={status}>
      <ins ref={node} className="adsbygoogle" style={{display:status==="unfilled"?"none":"block",width:"100%"}} data-ad-client={AD_PUBLISHER} data-ad-slot={slot} data-ad-format={placement==="rail"?"vertical":"horizontal"} data-full-width-responsive="false"/>

    </div>
    <Link className="rn-ad-contact" href="/advertise" onClick={()=>trackProductEvent("sponsor_contact_click",{placement,action:"open_advertising"})}>{c.contact} ↗</Link>
  </section>;
}
