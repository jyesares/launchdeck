import test from 'node:test';
import assert from 'node:assert/strict';
import {externalUrl,resolve} from './launcher.mjs';
test('explicit supported routes',()=>{
 for(const url of ['steam://run/730','steam://rungameid/252490','steam://store/730','vscode://settings/editor.fontSize']){
  assert.equal(externalUrl(url),url);
  assert.equal(resolve(url)[0].kind,'external');
 }
});
test('reject arbitrary protocols and routes',()=>{
 for(const url of ['javascript:alert(1)','file:///C:/test','steam://run/730//evil','steam://run/730?args=x','vscode://file/C:/test','steam://run/730%20','ms-settings:','steam://run/0']){
  assert.equal(externalUrl(url),null);
  assert.ok(resolve(url).every(x=>x.kind!=='external'));
 }
});
