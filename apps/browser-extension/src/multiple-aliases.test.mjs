import test from 'node:test';
import assert from 'node:assert/strict';
import {parseAliases,resolve} from './launcher.mjs';
const actions=[{id:'yt',name:'YouTube',alias:'youtube, yt',template:'https://www.youtube.com/results?search_query=%s'}];
test('aliases normalize whitespace and case',()=>assert.deepEqual(parseAliases(' YouTube, YT '),['youtube','yt']));
test('invalid and duplicate aliases are rejected',()=>{for(const value of ['yt,YT','yt,','youtube yt','a'.repeat(25)])assert.deepEqual(parseAliases(value),[]);});
test('both aliases resolve the same search',()=>assert.deepEqual(resolve('youtube lodash',{actions}),resolve('yt lodash',{actions})));
test('secondary alias autocompletes independently',()=>assert.equal(resolve('yt',{actions})[0].fill,'yt '));
