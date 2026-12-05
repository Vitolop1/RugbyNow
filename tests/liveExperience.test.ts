import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import LiveStatusBadge from '../app/components/LiveStatusBadge';
test('only explicitly observed in-play states render, with localized live text and original factual label',()=>{
 for(const [lang,word] of Object.entries({es:'EN VIVO',en:'LIVE',fr:'EN DIRECT',it:'IN DIRETTA'}))for(const state of ['LIVE','HT','extra-time','shootout']){
  const html=renderToStaticMarkup(React.createElement(LiveStatusBadge,{state,label:'0′',lang:lang as 'es'}));
  assert.ok(html.includes(word));assert.ok(html.includes('0′'));assert.ok(html.includes(`data-live-status="${state}"`));assert.ok(html.includes('aria-hidden="true"'));
 }
 for(const state of ['FT','NS','pending','suspended','delayed','after-extra-time','abandoned','CANC','postponed','unknown','live'])assert.equal(renderToStaticMarkup(React.createElement(LiveStatusBadge,{state,label:'Past kickoff'})),'');
 const once=renderToStaticMarkup(React.createElement(LiveStatusBadge,{state:'LIVE',label:'EN VIVO 12′',lang:'es'}));assert.equal(once.split('EN VIVO').length-1,1);
});
