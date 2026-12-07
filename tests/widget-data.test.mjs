import test from 'node:test';
import assert from 'node:assert/strict';
import {createWidgetData} from '../apps/browser-extension/src/widget-data.mjs';
import {encode,decode} from '../apps/browser-extension/src/storage-v2.mjs';
test('widget storage isolates IDs and returns copies',async()=>{const state={};let saves=0;const a=createWidgetData(state,'a',()=>++saves),b=createWidgetData(state,'b',()=>++saves);await a.set({count:1});const v=a.get();v.count=2;assert.equal(a.get().count,1);assert.equal(b.get(),null);await b.set(3);await a.clear();assert.equal(b.get(),3);assert.equal(saves,3);});
test('widget storage survives sync encoding including unknown widget IDs',()=>{const data=[{id:'future-widget',value:{text:'x'.repeat(10000)}}];assert.deepEqual(decode(encode({widgetData:data})).widgetData,data);});
test('oversized widget values do not change state',async()=>{const state={};const a=createWidgetData(state,'a',()=>{});await assert.rejects(a.set('x'.repeat(17000)));assert.equal(a.get(),null);});
