import test from 'node:test';
import assert from 'node:assert/strict';
import {widgets} from '../apps/browser-extension/src/widget-registry.mjs';
import {normalizeWorkspaces,moveToDesktop,deleteDesktop,availableWidgets} from '../apps/browser-extension/src/workspaces.mjs';
test('legacy layout migrates to existing desktops',()=>{const p=normalizeWorkspaces(undefined,[{id:'notes',width:2,hidden:true}]);assert.deepEqual(p.map(x=>x.id),['home','workspace']);assert.deepEqual(p[1].widgets[0],{id:'notes',width:2,hidden:true});});
test('move preserves widget configuration',()=>{const p=normalizeWorkspaces();const n=moveToDesktop(p,'notes','home');assert.equal(n[0].widgets.at(-1).id,'notes');assert.equal(p[1].widgets.length,2);});
test('delete desktop redistributes widgets',()=>{const n=deleteDesktop(normalizeWorkspaces(),'workspace','home');assert.equal(n.length,1);assert.equal(n[0].widgets.length,5);assert.equal(deleteDesktop(n,'home','home').length,1);});
test('new widgets are not automatically placed',()=>{const p=normalizeWorkspaces([{id:'custom',name:'Custom',widgets:[]}]);assert.equal(p[0].widgets.length,0);assert.deepEqual(availableWidgets(p).map(w=>w.id),widgets.map(w=>w.id));const initial=normalizeWorkspaces().flatMap(page=>page.widgets.map(w=>w.id));assert.deepEqual(initial.sort(),widgets.filter(w=>w.legacy).map(w=>w.id).sort());});
test('duplicate assignments are rejected',()=>{const p=normalizeWorkspaces([{id:'a',widgets:[{id:'notes'}]},{id:'b',widgets:[{id:'notes'}]}]);assert.equal(p[1].widgets.length,0);});
