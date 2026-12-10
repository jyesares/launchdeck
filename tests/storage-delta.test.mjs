import test from 'node:test';import assert from 'node:assert/strict';import {recordDelta} from '../apps/browser-extension/src/storage-delta.mjs';
test('only changed records produce operations',()=>{const a={id:'a',title:'A'},b={id:'b',title:'B'};assert.deepEqual(recordDelta({tasks:[a,b]},{tasks:[{...a,title:'AA'},b]}),[{type:'update',group:'tasks',id:'a',value:{id:'a',title:'AA'}}]);});
test('deletion never rewrites surviving records',()=>{const a={id:'a'},b={id:'b'};assert.deepEqual(recordDelta({notes:[a,b]},{notes:[b]}),[{type:'remove',group:'notes',id:'a'}]);});
test('pinned links without IDs use stable URL identity',()=>{assert.deepEqual(recordDelta({pinned:[]},{pinned:[{url:'https://example.com'}]}),[{type:'create',group:'pinned',id:'https://example.com',value:{url:'https://example.com'}}]);});
test('property ordering does not cause writes',()=>{assert.deepEqual(recordDelta({tasks:[{id:'a',done:false}]},{tasks:[{done:false,id:'a'}]}),[]);});
