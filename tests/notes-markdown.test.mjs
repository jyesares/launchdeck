import test from 'node:test';import assert from 'node:assert/strict';import {parseTags} from '../apps/browser-extension/src/widgets/notes/markdown.mjs';
test('note tags normalize and deduplicate',()=>assert.deepEqual(parseTags(' Work, work, , Ideas '),['work','ideas']));
test('note tags are bounded',()=>{assert.equal(parseTags(Array.from({length:20},(_,i)=>'tag'+i).join(',')).length,12);assert.equal(parseTags('a'.repeat(100))[0].length,40);});
