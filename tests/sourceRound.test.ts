import test from "node:test";
import assert from "node:assert/strict";
import {parseSourceRound} from "../lib/sourceRound";
import {getConfirmedMatchRound,type ConfirmedMatchBroadcast} from "../lib/matchBroadcasts";

test("round extraction never substitutes a kickoff date or a score",()=>{
  for(const text of ["22.10. 21:00 Montauban Oyonnax", "17.10.2026 14 26", "Pro D2 2026/2027", "Round of 16", "Quarter-finals"]){
    assert.equal(parseSourceRound("",text),null);
  }
  assert.equal(parseSourceRound("8"),8);
  assert.equal(parseSourceRound("Round 8"),8);
  assert.equal(parseSourceRound("", "France | Journée 8"),8);
  assert.equal(parseSourceRound("", "Fecha 12"),12);
});

test("official Pro D2 round requires the exact verified fixture and kickoff",()=>{
  const listings:ConfirmedMatchBroadcast[]=[{id:"lnr-12068-fr",competitionSlug:"fr-pro-d2",season:"2026-2027",home:"Montauban",away:"Oyonnax",startsAt:"2026-10-22T19:00:00Z",country:"FR",providerIds:["canal-plus-sport"],sourceName:"LNR",sourceUrl:"https://prod2.lnr.fr/feuille-de-match/2026-2027/j8/12068-montauban-oyonnax",checkedAt:"2026-10-20T12:00:00Z"}];
  const query={competitionSlug:"fr-pro-d2",home:"Montauban",away:"US Oyonnax",startsAt:"2026-10-22T19:00:00Z"};
  assert.equal(getConfirmedMatchRound(query,listings),8);
  assert.equal(getConfirmedMatchRound({...query,startsAt:"2026-10-23T19:00:00Z"},listings),null);
  assert.equal(getConfirmedMatchRound({...query,home:"Brive"},listings),null);
});
