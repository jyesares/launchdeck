import test from 'node:test';import assert from 'node:assert/strict';import {resolve} from '../apps/browser-extension/src/launcher.mjs';
test('native exact match',()=>assert.equal(resolve('calc',{native:[{id:'calc',title:'Calculator'}]})[0].kind,'native'));
test('no native partial or arguments',()=>{for(const q of ['cal','calc x'])assert.ok(!resolve(q,{native:[{id:'calc',title:'Calculator'}]}).some(x=>x.kind==='native'));});
test('distinct native actions',()=>assert.equal(resolve('Tool',{native:[{id:'a',title:'Tool'},{id:'b',title:'Tool'}]}).length,2));
