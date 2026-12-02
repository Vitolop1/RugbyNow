import assert from 'node:assert/strict';
import test from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import RugbyBall,{RugbyBallArt} from '../app/components/RugbyBall';
test('rugby art is decorative, local and preserves its named public export',()=>{
 const html=renderToStaticMarkup(createElement(RugbyBallArt,{shadow:false}));
 assert.match(html,/viewBox="0 0 180 160"/);assert.match(html,/aria-hidden="true"/);assert.doesNotMatch(html,/rn-ball-shadow|<image|https?:/);assert.match(html,/<ellipse/);
});
test('motion class is opt-in and the default empty-state ball stays quiet',()=>{
 const quiet=renderToStaticMarkup(createElement(RugbyBall));assert.doesNotMatch(quiet,/rn-rugby-spinning/);
 const moving=renderToStaticMarkup(createElement(RugbyBall,{spinning:true,small:true}));assert.match(moving,/rn-rugby-spinning/);assert.match(moving,/rn-rugby-small/);
});
