import test from 'node:test';
import assert from 'node:assert/strict';
import {externalUrl,resolve} from './launcher.mjs';
test('explicit supported routes',()=>{
 for(const url of ['steam://run/730','steam://rungameid/252490','steam://store/730','vscode://settings/editor.fontSize']){
  assert.equal(externalUrl(url),url);
  assert.equal(resolve(url).length,0);
 }
});
test('reject arbitrary protocols and routes',()=>{
 for(const url of ['javascript:alert(1)','file:///C:/test','steam://run/730//evil','steam://run/730?args=x','vscode://file/C:/test','steam://run/730%20','ms-settings:','steam://run/0']){
  assert.equal(externalUrl(url),null);
  assert.ok(resolve(url).every(x=>x.kind!=='external'));
 }
});

import {expandExternal,templateExample} from './launcher.mjs';
import {catalogApps} from './protocol-apps.mjs';
test('parameterized routes encode input and validate final URI',()=>{
 assert.equal(expandExternal('spotify:search:%s','dub reggae'),'spotify:search:dub%20reggae');
 assert.equal(expandExternal('steam://run/%s','252490'),'steam://run/252490');
 assert.equal(expandExternal('steam://run/%s','730?args=x'),null);
 assert.equal(templateExample('%s://run/730'),null);
 assert.equal(templateExample('spotify:search:%s:%s'),null);
 assert.equal(expandExternal('spotify:search:%s','\nfoo\nbar'),null);
});
test('enabled parameterized app resolves by alias',()=>{
 const apps=catalogApps([{id:'music',title:'Music',alias:'spotify',url:'spotify:search:%s',approvedUri:'spotify:search:%s',enabled:false}]);const app=apps[0];
 assert.equal(app.enabled,false);
 assert.equal(resolve('spotify reggae',{protocolApps:apps}).length,0);
 app.enabled=true;
 assert.equal(resolve('spotify reggae',{protocolApps:apps})[0].url,'spotify:search:reggae');
 assert.equal(resolve('spotify',{protocolApps:apps})[0].fill,'spotify ');
});

test('empty catalog and persistence of user configured apps',()=>{
 assert.deepEqual(catalogApps([]),[]);
 const app={id:'music',title:'Music',alias:'music',url:'spotify:search:%s',approvedUri:'spotify:search:%s',enabled:true};
 assert.deepEqual(catalogApps([app]),[app]);
 assert.deepEqual(catalogApps([app],['music']),[]);
 assert.equal(resolve('music reggae',{protocolApps:catalogApps([app])})[0].url,'spotify:search:reggae');
});

import {customStaticUrl,approvedAppUrl} from './launcher.mjs';
test('custom URI approval is exact and never permits arbitrary templates',()=>{
 const url='discord://-/channels/@me';
 assert.equal(customStaticUrl(url),url);
 assert.equal(approvedAppUrl({url}),null);
 assert.equal(approvedAppUrl({url,approvedUri:url}),url);
 assert.equal(approvedAppUrl({url:url+'/other',approvedUri:url}),null);
 assert.equal(resolve(url).length,0);
 for(const value of ['file:///C:/test','javascript:alert','ms-msdt:foo','discord://-/channels/%s','discord://-/../foo','steam://install/730','discord://foo?arg=bar'])assert.equal(customStaticUrl(value),null);
});

import {approvedLaunch} from './launcher.mjs';
test('all routes require approval, including legacy configured apps',()=>{
 const app={id:'music',title:'Music',alias:'music',url:'spotify:search:%s',enabled:true};
 assert.equal(catalogApps([app])[0].enabled,false);
 assert.equal(resolve('music reggae',{protocolApps:[app]}).length,0);
 const approved={...app,approvedUri:app.url};
 assert.equal(approvedLaunch(approved,'spotify:search:reggae'),true);
 assert.equal(approvedLaunch({...approved,enabled:false},'spotify:search:reggae'),false);
 assert.equal(approvedLaunch({...approved,url:'steam://run/%s'},'steam://run/730'),false);
 assert.equal(approvedLaunch(approved,'spotify:search:%00'),false);
});
