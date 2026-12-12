import test from 'node:test';
import assert from 'node:assert/strict';
import {createWriteGate} from '../apps/browser-extension/src/write-gate.mjs';
test('offline freezes writes even after reconnect',async()=>{
 let online=true,calls=0;
 const gate=createWriteGate({online:()=>online});
 online=false;
 await assert.rejects(gate.write(()=>++calls));
 online=true;
 await assert.rejects(gate.write(()=>++calls));
 assert.equal(calls,0);
});
test('failed write blocks subsequent operations',async()=>{
 const gate=createWriteGate({online:()=>true});
 await assert.rejects(gate.write(()=>{throw Error('quota');}));
 await assert.rejects(gate.write(()=>assert.fail('must not replay')));
 assert.equal(gate.reason,'failed');
});
test('uninitialized session cannot write',async()=>{
 const gate=createWriteGate({initialized:false,online:()=>true});
 await assert.rejects(gate.write(()=>assert.fail('must not write')));
});
test('fresh online session permits writes',async()=>{
 const gate=createWriteGate({online:()=>true});
 assert.equal(await gate.write(()=> 'sync'),'sync');
 assert.equal(gate.canWrite(),true);
});
test('explicit offline event freezes session',async()=>{
 const gate=createWriteGate({online:()=>true});
 gate.freeze('offline');
 await assert.rejects(gate.write(()=>assert.fail('must not write')));
});
