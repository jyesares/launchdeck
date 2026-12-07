import test from 'node:test';
import assert from 'node:assert/strict';
import {widgets,validateWidgets} from '../apps/browser-extension/src/widget-registry.mjs';
test('built-in widget definitions are valid',()=>assert.equal(validateWidgets(widgets),widgets));
test('duplicate widget IDs are rejected',()=>assert.throws(()=>validateWidgets([widgets[0],widgets[0]])));
test('invalid widget width is rejected',()=>assert.throws(()=>validateWidgets([{...widgets[0],width:4}])));
