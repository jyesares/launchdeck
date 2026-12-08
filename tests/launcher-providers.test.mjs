import test from 'node:test';
import assert from 'node:assert/strict';
import {createLauncherProviders} from '../apps/browser-extension/src/launcher-providers.mjs';
test('providers namespace results, constrain ranking and dispatch by identity',()=>{
 let opened;
 const registry=createLauncherProviders([{id:'notes',launcher:()=>({search:()=>[{id:'1',title:'Note',score:999,url:'javascript:bad'}],open:id=>opened=id})}],()=>({}));
 const [result]=registry.search('note');
 assert.equal(result.id,'widget:notes:1');assert.equal(result.score,180);assert.equal(result.url,undefined);
 assert.equal(registry.open(result),true);assert.equal(opened,'1');
 assert.equal(registry.open({...result,providerId:'missing'}),false);
});
test('widgets without providers and invalid search results are ignored',()=>{
 const registry=createLauncherProviders([{id:'empty'},{id:'test',launcher:()=>({search:()=>[null,{id:'x',title:''}],open(){}})}],()=>({}));
 assert.deepEqual(registry.search('x'),[]);
});
