import test from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import catalog from "../scripts/autopilot/competition-catalog.json";
import SevensCalendar from "../app/components/SevensCalendar";
import {verifiedSevensStops,nextSevensStop,searchSevensStops,sevensDate,SEVENS_COPY} from "../lib/sevensCalendar";
test("nine confirmed 2026/2027 venues retain all civil dates, source attribution and gender scope",()=>{
 const before=JSON.stringify(catalog),stops=verifiedSevensStops(catalog);assert.equal(stops.length,9);assert.equal(new Set(stops.map(e=>e.id)).size,9);assert.equal(JSON.stringify(catalog),before);
 assert.deepEqual(stops.map(e=>e.startsOn),["2026-11-28","2026-12-05","2027-01-30","2027-02-06","2027-03-06","2027-03-13","2027-04-09","2027-05-21","2027-05-28"]);
 const cape=nextSevensStop(stops,"2026-12-04")!;assert.equal(cape.city,"Cape Town");assert.equal(cape.endsOn,"2026-12-06");assert.equal(cape.season,"2026/2027");assert.equal(nextSevensStop(stops,"2027-06-01"),undefined);assert.equal(nextSevensStop(stops,"bad-day"),undefined);
 assert.match(sevensDate(cape.startsOn,"en"),/5 Dec 2026/);assert.match(sevensDate(cape.endsOn,"en"),/6 Dec 2026/);
});
test("bounded corrupt catalogue worlds fail closed and leave inputs unchanged",()=>{
 for(const change of[{startsOn:"2026-02-30"},{endsOn:"2026-01-01"},{source:"javascript:alert(1)"},{source:"https://www.world.rugby@evil.invalid/news"},{season:"2026"},{season:"2026/2028"},{genders:["men"]},{discipline:"rugby-union"},{license:"unknown"},{licensedCalendarSource:"https://evil.invalid"}]){const bad={...catalog,events:[{...catalog.events[1],...change}]};const before=JSON.stringify(bad);assert.deepEqual(verifiedSevensStops(bad),[]);assert.equal(JSON.stringify(bad),before);}
 assert.deepEqual(verifiedSevensStops({events:[catalog.events[1],catalog.events[1]]}),[]);
 assert.deepEqual(verifiedSevensStops({events:[catalog.events[1],{...catalog.events[1],id:"alternate-id"}]}),[]);
});
test("actual SSR component covers four languages, accessible disclosure, search and honest coverage",()=>{
 const stops=verifiedSevensStops(catalog);for(const lang of["es","en","fr","it"]as const){const html=renderToStaticMarkup(React.createElement(SevensCalendar,{stops,lang,today:"2026-12-04"}));assert.ok(html.includes(SEVENS_COPY[lang].title));assert.ok(html.includes(SEVENS_COPY[lang].note));assert.equal((html.match(/data-sevens-stop=/g)||[]).length,9);assert.ok(html.includes("<details"));assert.ok(html.includes("CC BY-SA 4.0"));assert.ok(!html.includes("match-"));assert.ok(html.includes("2026-12-05"));}
 assert.equal(searchSevensStops(stops,"Ciudad del Cabo","es")[0].city,"Cape Town");assert.equal(searchSevensStops(stops,"Cape Town","es")[0].city,"Cape Town");assert.equal(searchSevensStops(stops,"Citta del Capo","it")[0].city,"Cape Town");assert.deepEqual(searchSevensStops(stops,"not a tournament","en"),[]);
});
