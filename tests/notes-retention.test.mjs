import test from 'node:test';import assert from 'node:assert/strict';import {expiredTrashIds,remainingTrashDays} from '../apps/browser-extension/src/widgets/notes/model.mjs';
const day=86400000,now=100*day;
test('only expired trash is eligible',()=>{const notes=[{id:'a'},{id:'b',archived:true},{id:'c',deletedAt:now-30*day},{id:'d',deletedAt:now-29*day},{id:'e',deletedAt:now+day}];assert.deepEqual(expiredTrashIds(notes,30,now),['c']);assert.deepEqual(expiredTrashIds(notes,null,now),[]);assert.equal(remainingTrashDays(notes[3],30,now),1);});
