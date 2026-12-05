// Prompt: prompts/live-experience.prompt.md

import React from "react";
const liveWords={es:'EN VIVO',en:'LIVE',fr:'EN DIRECT',it:'IN DIRETTA'};
/** Only a confirmed in-play state may receive the red badge. */
export default function LiveStatusBadge({state,label,lang='en'}:{state:string;label:string;lang?:'es'|'en'|'fr'|'it'}){
 if(!["LIVE","HT","extra-time","shootout"].includes(state))return null;
 const live=liveWords[lang];
 const text=label.toLocaleUpperCase().includes(live)?label:`${live} · ${label}`;
 return <span className="rn-live-badge" data-live-status={state}><span aria-hidden="true"/>{text}</span>;
}
