import test from 'node:test';
import assert from 'node:assert/strict';
import {createV3Persistence,META} from '../apps/browser-extension/src/storage-v3-persistence.mjs';
import {recordKey} from '../apps/browser-extension/src/storage-v3.mjs';

function fixture(options={}){
 const data={[META]:{version:3},...options.data};
 const calls=[];
 const sync={async get(){return structuredClone(data);},async set(values){calls.push('set');Object.assign(data,values);},async remove(keys){calls.push('remove');for(const key of keys)delete data[key];},...options.limits};
 return {data,calls,store:createV3Persistence(sync,{online:options.online??(()=>true)})};
}
test('v3 persistence writes and deletes independent records',async()=>{
 const {store,data}=fixture();
 const note={id:'a',title:'A',body:'text'};
 await store.saveState({notes:[note]},{notes:[]});
 assert.deepEqual((await store.readSyncedState()).notes,[note]);
 await store.saveState({notes:[]},{notes:[note]});
 assert.equal(Object.hasOwn(data,recordKey('notes','a')),false);
});
test('v3 persistence rejects offline writes without mutation',async()=>{
 const {store,calls}=fixture({online:()=>false});
 await assert.rejects(store.saveState({notes:[]},{notes:[]}),/Offline/);
 assert.deepEqual(calls,[]);
});
test('v3 persistence rejects oversized records before mutation',async()=>{
 const {store,calls}=fixture({limits:{QUOTA_BYTES_PER_ITEM:100}});
 await assert.rejects(store.saveState({notes:[{id:'a',body:'x'.repeat(200)}]},{notes:[]}),/quota/);
 assert.deepEqual(calls,[]);
});
test('v3 persistence requires a baseline',async()=>{
 const {store,calls}=fixture();
 await assert.rejects(store.saveState({notes:[]}),/baseline/);
 assert.deepEqual(calls,[]);
});
test('v3 persistence does not recreate a remotely deleted record',async()=>{
 const {store,calls}=fixture();
 await store.saveState({notes:[{id:'a',body:'edited'}]},{notes:[{id:'a',body:'old'}]});
 assert.deepEqual(calls,[]);
});
