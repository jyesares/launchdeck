import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from './launcher.mjs';
const actions=[
 {id:'g',name:'Google',alias:'g',template:'https://google.com/search?q=%s'},
 {id:'npm',name:'npm',alias:'npm',template:'https://npmjs.com/search?q=%s',pattern:'always'},
 {id:'gh',name:'GitHub',alias:'gh',template:'https://github.com/search?q=%s'},
 {id:'ticket',name:'Tickets',alias:'t',template:'https://example.com/?q=%s',pattern:'ticket'}
];
test('generic search includes preferred and opted-in actions only',()=>{
 assert.deepEqual(resolve('lodash',{actions,preferredAction:'g',usage:{npm:100}}).map(x=>x.id),['g','npm']);
});
test('explicit alias overrides generic suggestions',()=>{
 assert.deepEqual(resolve('gh lodash',{actions,preferredAction:'g'}).map(x=>x.id),['gh']);
});
test('preferred always action is not duplicated',()=>{
 assert.deepEqual(resolve('lodash',{actions,preferredAction:'npm'}).map(x=>x.id),['npm']);
});
test('ticket matches retain priority',()=>{
 assert.deepEqual(resolve('ABC-123',{actions,preferredAction:'g'}).map(x=>x.id),['ticket','g','npm']);
});
