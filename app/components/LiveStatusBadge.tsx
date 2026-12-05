// Prompt: prompts/live-experience.prompt.md

import React from "react";
import {isObservedLive} from "@/lib/livePresentation";
const liveWords={es:'EN VIVO',en:'LIVE',fr:'EN DIRECT',it:'IN DIRETTA'};
/** Only a confirmed in-play state may receive the red badge. */
export default function LiveStatusBadge({state,label,lang='en'}:{state:string;label:string;lang?:'es'|'en'|'fr'|'it'}){
 if(!isObservedLive(state))return null;
 const live=liveWords[lang];
 const text=label.toLocaleUpperCase().includes(live)?label:`${live} · ${label}`;
 return <span className="rn-live-badge" data-live-status={state}><span aria-hidden="true"/>{text}</span>;
}
