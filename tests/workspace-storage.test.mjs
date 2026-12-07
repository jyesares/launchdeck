import test from 'node:test';
import assert from 'node:assert/strict';
import {encode,decode,normalize,META,bytes} from '../apps/browser-extension/src/storage-v2.mjs';
import {normalizeWorkspaces,moveToDesktop} from '../apps/browser-extension/src/workspaces.mjs';
test('workspace configuration survives sync encoding',()=>{const state=normalize({workspaces:moveToDesktop(normalizeWorkspaces(),'notes','home'),notes:[{id:'n',title:'Title',body:'Body'}]});assert.deepEqual(decode(encode(state)),state);});
test('legacy metadata remains readable',()=>{const state=normalize({});assert.deepEqual(decode(encode(state)),state);assert.equal(normalizeWorkspaces(state.workspaces,state.layout).length,2);});
test('maximum desktop metadata fits sync item quota',()=>{const workspaces=Array.from({length:20},(_,i)=>({id:'x'.repeat(60)+i,name:'😀'.repeat(20),widgets:[]}));const records=encode({workspaces});assert.ok(bytes(META,records[META])<=8192);});
