import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from '../apps/browser-extension/src/launcher.mjs';
test('duplicate site uses pinned then bookmark then frequent',()=>{
 const url='https://example.com/',pinned=[{title:'Dashboard',url}],bookmarks=[{title:'Example bookmark',url}],topSites=[{title:'Example frequent',url}];
 for(const [p,b,kind] of [[pinned,bookmarks,'pinned'],[[],bookmarks,'bookmark'],[[],[],'frequent']]){
  const result=resolve('example',{pinned:p,bookmarks:b,topSites});
  assert.equal(result.length,1);assert.equal(result[0].kind,kind);
 }
});
test('alternate bookmark title matches canonical pinned site',()=>{
 const result=resolve('documentation',{pinned:[{title:'Work',url:'https://example.com'}],bookmarks:[{title:'Documentation',url:'https://example.com/'}]});
 assert.equal(result.length,1);assert.equal(result[0].kind,'pinned');
});
test('bookmark priority beats frequent title prefix',()=>{
 const result=resolve('docs',{bookmarks:[{title:'Project docs',url:'https://example.com'}],topSites:[{title:'Docs',url:'https://other.example'}]});
 assert.deepEqual(result.map(r=>r.kind),['bookmark','frequent']);
});
