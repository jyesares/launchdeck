import test from 'node:test';
import assert from 'node:assert/strict';
import {createV3Storage} from '../apps/browser-extension/src/storage-v3-adapter.mjs';

function fixture(){
 const data={'launchdeck.v2.meta':{version:2}};
 const sync={async get(){return structuredClone(data);},async set(values){Object.assign(data,values);},async remove(keys){for(const key of keys)delete data[key];},async getBytesInUse(){return 123;}};
 const local={async getBytesInUse(){return 45;}};
 return {data,store:createV3Storage({sync,local},{online:()=>true})};
}
test('v3 adapter loads defaults without persisting or migrating',async()=>{
 const {data,store}=fixture();
 const result=await store.loadState();
 assert.equal(result.mode,'uninitialized');
 assert.equal(result.state.actions.length,3);
 assert.deepEqual(Object.keys(data),['launchdeck.v2.meta']);
});
test('v3 adapter initializes and round trips application state',async()=>{
 const {store,data}=fixture();
 await store.initialize();
 const {state,mode}=await store.loadState();
 assert.equal(mode,'sync');
 const note={id:'a',title:'A',body:'text'};
 await store.saveState({...state,notes:[note]},state);
 assert.deepEqual((await store.readSyncedState()).notes,[note]);
 assert.equal(data['launchdeck.v2.meta'].version,2);
});
test('v3 adapter excludes deletion history',async()=>{
 const {store}=fixture();
 await store.initialize({noteTombstones:[{id:'a',deletedAt:1}],noteTrashRetention:30});
 const {state}=await store.loadState();
 assert.equal(Object.hasOwn(state,'noteTombstones'),false);
 assert.equal(Object.hasOwn(state,'noteTrashRetention'),false);
});
test('v3 adapter exposes storage usage',async()=>{
 const {store}=fixture();
 assert.deepEqual(await store.storageUsage(),{sync:123,local:45,limit:102400});
});
