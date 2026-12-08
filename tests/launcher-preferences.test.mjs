import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from '../apps/browser-extension/src/launcher.mjs';
import {recordChoice,preferenceBoost} from '../apps/browser-extension/src/launcher-preferences.mjs';
const now=1700000000000,key='query-hash',actions=[{id:'g',name:'Google',alias:'g',template:'https://google.com/search?q=%s'}],bookmarks=[{title:'JavaScript',url:'https://example.com/js'}];
test('repeated choices promote generic search for only the same query',()=>{
 const options={actions,bookmarks,now};const initial=resolve('javascript',options);assert.equal(initial[0].kind,'bookmark');
 const google=initial.find(r=>r.kind==='search');let history=[];
 for(let i=0;i<5;i++)history=recordChoice(history,key,google,now);
 assert.equal(resolve('javascript',{...options,history,queryHash:key})[0].kind,'search');
 assert.equal(resolve('javascript',{...options,history,queryHash:'other'})[0].kind,'bookmark');
 assert.equal(resolve('g javascript',{...options,history,queryHash:key})[0].score,1000);
 assert.equal(preferenceBoost(google,history,key,now+14*86400000),55);
 assert.equal(preferenceBoost(google,history,key,now+91*86400000),0);
});
test('history bounded and direct URLs and explicit aliases not learned',()=>{
 let h=[];const item={kind:'search',id:'g',score:60};
 for(let i=0;i<400;i++)h=recordChoice(h,String(i),item,now+i);
 assert.equal(h.length,300);
 assert.equal(recordChoice(h,key,{...item,score:1000},now),h);
 assert.equal(recordChoice(h,key,{kind:'url',url:'https://example.com'},now),h);
});
