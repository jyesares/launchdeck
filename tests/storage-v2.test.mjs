import test from 'node:test';
import assert from 'node:assert/strict';
import {encode,decode,plan,bytes,normalize,createStorage,META,BACKUP,PENDING} from '../apps/browser-extension/src/storage-v2.mjs';
const sample=normalize({notes:[{id:'n',title:'Note',body:'😀"\\'.repeat(5000)}],tasks:[{id:'t',title:'Task',done:false}]});
function area(initial={}){const data=structuredClone(initial);return {data,async get(keys){return structuredClone(keys===null?data:Object.fromEntries((Array.isArray(keys)?keys:[keys]).filter(k=>k in data).map(k=>[k,data[k]])));},async set(v){Object.assign(data,structuredClone(v));},async remove(keys){for(const k of Array.isArray(keys)?keys:[keys])delete data[k];},async getBytesInUse(){return Object.entries(data).reduce((n,[k,v])=>n+bytes(k,v),0);}};}
test('round trip and chunk limits',()=>{const r=encode(sample);assert.deepEqual(decode(r),sample);assert.ok(Object.entries(r).every(([k,v])=>bytes(k,v)<=8192));});
test('incremental update',()=>{const a=encode(sample),b=encode({...sample,tasks:[{...sample.tasks[0],done:true}]});assert.equal(Object.keys(plan(b,a).set).length,1);});
test('deletion removes chunks',()=>{const a=encode(sample),b=encode({...sample,notes:[]});assert.ok(plan(b,a).remove.length>1);});
test('quota includes foreign keys',()=>assert.throws(()=>plan(encode(sample),{foreign:'x'.repeat(102400)})));
test('legacy migration',async()=>{const local=area(),sync=area({'launchdeck.v1':{note:'legacy'}});const store=createStorage({local,sync});const result=await store.loadState();assert.equal(result.state.notes[0].body,'legacy');assert.ok(sync.data[META]);assert.ok(!sync.data['launchdeck.v1']);assert.ok(local.data[BACKUP]);});
test('failed sync retains backup',async()=>{const local=area(),sync=area();sync.set=async()=>{throw Error('offline');};const store=createStorage({local,sync});assert.equal(await store.saveState(sample),'local');assert.ok(local.data[PENDING]);assert.deepEqual((await store.loadState()).state,sample);});
test('missing chunks rejected',()=>{const r=encode(sample);delete r[Object.keys(r).find(k=>k.includes('.notes.n.'))];assert.throws(()=>decode(r));});

test('empty sync startup never publishes defaults',async()=>{const local=area(),sync=area();await createStorage({local,sync}).loadState();assert.deepEqual(sync.data,{});assert.deepEqual(local.data,{});});
test('missing sync metadata preserves existing backup without publishing',async()=>{const local=area({[BACKUP]:sample}),sync=area();const result=await createStorage({local,sync}).loadState();assert.deepEqual(result.state,sample);assert.deepEqual(sync.data,{});assert.deepEqual(local.data[BACKUP],sample);});
test('unchanged startup preserves previous recovery snapshot',async()=>{const empty=normalize({}),key='launchdeck.v2.previous-backup',local=area({[BACKUP]:empty,[key]:sample}),sync=area(encode(empty));await createStorage({local,sync}).loadState();assert.deepEqual(local.data[key],sample);});
