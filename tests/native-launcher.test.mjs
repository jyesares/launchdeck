import test from 'node:test';import assert from 'node:assert/strict';import {resolve} from '../apps/browser-extension/src/launcher.mjs';
test('native exact match',()=>assert.equal(resolve('calc',{native:[{id:'calc',title:'Calculator'}]})[0].kind,'native'));
test('native partial title and alias search',()=>{
 const native=[{id:'calc',title:'Calculator',alias:'math'}];
 for(const q of ['cal','culat','mat'])assert.equal(resolve(q,{native})[0].id,'calc');
});
test('native search does not accept arbitrary arguments',()=>{
 const native=[{id:'calc',title:'Calculator',alias:'math'}];
 for(const q of ['calc x','math --flag','calc.exe /x'])assert.ok(!resolve(q,{native}).some(x=>x.kind==='native'));
});
test('distinct native actions',()=>assert.equal(resolve('Tool',{native:[{id:'a',title:'Tool'},{id:'b',title:'Tool'}]}).length,2));
