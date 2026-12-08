import test from 'node:test';import assert from 'node:assert/strict';import {bookmarkFolders,matchingBookmarks} from '../apps/browser-extension/src/bookmark-editor.mjs';
const tree=[{id:'0',children:[{id:'1',title:'Bar',children:[{id:'2',title:'Dev',children:[{id:'3',parentId:'2',url:'https://example.com',title:'Example'}]}]},{id:'4',title:'Managed',unmodifiable:'managed',children:[]}]}];
test('bookmark folders exclude root and managed folders',()=>assert.deepEqual(bookmarkFolders(tree),[{id:'1',label:'Bar'},{id:'2',label:'Bar / Dev'}]));
test('bookmark matching normalizes URLs and rejects unsafe schemes',()=>{assert.equal(matchingBookmarks(tree,'https://example.com/')[0].id,'3');assert.deepEqual(matchingBookmarks(tree,'javascript:alert(1)'),[]);});
