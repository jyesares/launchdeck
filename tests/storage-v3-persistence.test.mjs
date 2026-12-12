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

test('v3 initialization is explicit and preserves unrelated keys',async()=>{
 const data={foreign:42};
 const sync={async get(){return structuredClone(data);},async set(values){Object.assign(data,values);}};
 const store=createV3Persistence(sync,{online:()=>true});
 assert.equal(await store.readSyncedState(),null);
 assert.deepEqual(data,{foreign:42});
 await store.initialize({notes:[{id:'a',body:'text'}]});
 assert.equal(data.foreign,42);
 assert.equal((await store.readSyncedState()).notes[0].id,'a');
 await assert.rejects(store.initialize({}),/already exists/);
});
test('v3 initialization rejects incomplete namespaces',async()=>{
 const sync={async get(){return {'ld3.n.a':{r:1,v:{id:'a'}}};}};
 const store=createV3Persistence(sync,{online:()=>true});
 await assert.rejects(store.initialize({}),/incomplete/);
});
test('v3 initialization checks quota before writing',async()=>{
 const sync={QUOTA_BYTES:1,async get(){return {};},async set(){assert.fail('unexpected write');}};
 const store=createV3Persistence(sync,{online:()=>true});
 await assert.rejects(store.initialize({}),/quota/);
});
test('v3 partial write reports observed state without automatic retry',async()=>{
 const old={id:'a',body:'old'},next={id:'b',body:'new'};
 const data={[META]:{version:3},[recordKey('notes','a')]:{r:1024,v:old}};
 let writes=0;
 const sync={async get(){return structuredClone(data);},async set(values){writes++;Object.assign(data,values);},async remove(){throw Error('remove failed');}};
 const store=createV3Persistence(sync,{online:()=>true});
 await assert.rejects(store.saveState({notes:[next]},{notes:[old]}),error=>{
  assert.equal(error.code,'SYNC_WRITE_UNCERTAIN');
  assert.deepEqual(error.syncedState.notes.map(n=>n.id).sort(),['a','b']);
  return true;
 });
 assert.equal(writes,1);
});
test('v3 offline initialization never writes',async()=>{
 const sync={async get(){assert.fail('unexpected read');}};
 const store=createV3Persistence(sync,{online:()=>false});
 await assert.rejects(store.initialize({}),/Offline/);
});
