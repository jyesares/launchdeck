import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from '../apps/browser-extension/src/launcher.mjs';
test('folder results retain distinct native identities and paths',()=>{const results=resolve('work',{folders:[{id:'1',title:'Work',detail:'Bar › Work'},{id:'2',title:'Work',detail:'Other › Work'}]});assert.deepEqual(results.map(x=>x.folderId),['1','2']);assert.ok(results.every(x=>x.kind==='folder'&&!x.url));});
