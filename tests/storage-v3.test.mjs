import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecordStore} from '../apps/browser-extension/src/storage-v3.mjs';
function area(){const data={};return {data,async get(){return structuredClone(data);},async set(v){Object.assign(data,structuredClone(v));},async remove(k){delete data[k];}};}
test('1000 create/delete cycles leave no residual records',async()=>{const sync=area(),store=createRecordStore(sync);for(let i=0;i<1000;i++){await store.create('notes',String(i),{title:'',body:''});await store.remove('notes',String(i));}assert.deepEqual(await store.usage(),{bytes:0,keys:0});});
test('offline mutations rejected',async()=>{const sync=area(),store=createRecordStore(sync,{online:()=>false});await assert.rejects(store.create('notes','a',{}),/Offline/);await assert.rejects(store.remove('notes','a'),/Offline/);assert.deepEqual(sync.data,{});});
test('stale update does not recreate deleted record',async()=>{const store=createRecordStore(area());await store.create('notes','a',{});await store.remove('notes','a');await assert.rejects(store.update('notes','a',{body:'stale'}),/no longer exists/);});
test('independent records preserved and quota failure leaves data intact',async()=>{const sync=area(),store=createRecordStore(sync);await store.create('tasks','a',{title:'A'});await store.create('tasks','b',{title:'B'});await store.update('tasks','a',{title:'AA'});await assert.rejects(store.update('tasks','b',{title:'x'.repeat(9000)}),/quota/);assert.deepEqual(await store.list('tasks'),[{id:'a',value:{title:'AA'}},{id:'b',value:{title:'B'}}]);});
