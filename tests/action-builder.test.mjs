import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTemplate,candidates} from '../apps/browser-extension/src/action-builder.mjs';
test('number in path',()=>{const u='https://example.com/items/12345';assert.deepEqual(buildTemplate(u,u.lastIndexOf('12345'),u.length),{template:'https://example.com/items/%s',value:'12345',pattern:'number'});});
test('only selected occurrence',()=>{const u='https://example.com/123?q=123';assert.equal(buildTemplate(u,u.lastIndexOf('123'),u.length).template,'https://example.com/123?q=%s');});
test('encoded query',()=>{const u='https://example.com/?q=hello%20world';assert.equal(candidates(u)[0].value,'hello world');});
test('reject unsafe or invalid selection',()=>{for(const u of ['javascript:123','https://user:pass@example.com/123'])assert.throws(()=>buildTemplate(u,u.length-3,u.length));assert.throws(()=>buildTemplate('https://example.com/123',8,15));});
test('ticket detection',()=>{const u='https://example.com/ABC-123';assert.equal(candidates(u)[0].pattern,'ticket');});
