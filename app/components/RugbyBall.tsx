// Prompt: prompts/rugby-ball.prompt.md

/** Quiet rugby oval, shared by decorative loading and sponsor artwork. */
export function RugbyBallArt({shadow=true}:{shadow?:boolean}){
 return <svg viewBox="0 0 180 160" fill="none" aria-hidden="true">
  {shadow&&<ellipse className="rn-ball-shadow" cx="90" cy="132" rx="38" ry="3" fill="currentColor" opacity=".12"/>}
  <g className="rn-ball-body"><g transform="rotate(-28 90 76)">
   <ellipse cx="90" cy="76" rx="57" ry="30" fill="#f8fbf9" stroke="#286148" strokeWidth="2.4"/>
   <path d="M42 60c24 3 45 16 65 39M73 48c4 16 20 31 62 43" stroke="#286148" strokeWidth="2" strokeLinecap="round"/>
   <path d="M48 55c15-7 32-9 49-6" stroke="white" strokeWidth="2.5" strokeLinecap="round" opacity=".8"/>
  </g></g>
 </svg>;
}
export default function RugbyBall({spinning=false,small=false}:{spinning?:boolean;small?:boolean}){
 return <span className={`rn-rugby-loader ${spinning?'rn-rugby-spinning':''} ${small?'rn-rugby-small':''}`} aria-hidden="true"><RugbyBallArt/></span>;
}
