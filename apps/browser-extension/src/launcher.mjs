export function parseAliases(value,max=24){
 if(typeof value!=='string')return [];
 const aliases=value.split(',').map(a=>a.trim().toLowerCase());
 return aliases.length<=10&&aliases.every(a=>/^[a-z0-9_-]+$/.test(a)&&a.length<=max)&&new Set(aliases).size===aliases.length?aliases:[];
}
// Pure launcher resolver. No browser APIs or side effects.
export function httpUrl(value) {
  try { const u=new URL(value); return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null; } catch { return null; }
}
// Explicit, narrowly scoped external protocol routes; no arbitrary schemes.
export function externalUrl(value){
 if(typeof value!=='string'||value.length>512||/[\s\\]/.test(value))return null;
 if(/^steam:\/\/(?:run|rungameid|store)\/[1-9]\d{0,9}$/i.test(value))return value;
 if(/^spotify:search:(?:[a-z0-9_.!~*'()-]|%[0-9a-f]{2})+$/i.test(value)){try{if(!/[\x00-\x1f\x7f]/.test(decodeURIComponent(value.slice('spotify:search:'.length))))return value;}catch{}}
 if(/^vscode:\/\/settings\/[a-z0-9._-]+$/i.test(value))return value;
 return null;
}
// Custom routes are exact, local user approvals, never generic scheme permissions.
export function customStaticUrl(value){
 if(typeof value!=='string'||value.length>512||!/^([a-z][a-z0-9+.-]{1,39}):[a-z0-9/@._~+-]+$/i.test(value))return null;
 const scheme=value.split(':')[0].toLowerCase();
 if(/^(?:https?|file|javascript|data|blob|filesystem|about|view-source|vbscript|shell|search|search-ms|mshta|ms-msdt|ms-officecmd|ms-appinstaller|ms-settings|ms-windows-store|steam|spotify|vscode|vscode-insiders|mailto|tel|sms|ftp|smb|intent|magnet|powershell|cmd|resource|jar|ws|wss|opera|edge|brave|firefox|safari|chrome|chromium|devtools)(?:$|-)/.test(scheme)||scheme.startsWith('ms-'))return null;
 if(value.includes('..'))return null;
 return value;
}
export function approvedAppUrl(app){
 return app.approvedUri===app.url?(templateExample(app.url)||customStaticUrl(app.url)):null;
}
export function templateExample(template){
 if(typeof template!=='string')return null;
 if(!template.includes('%s'))return externalUrl(template);
 if(!/^(?:steam:\/\/(?:run|rungameid|store)\/|vscode:\/\/settings\/|spotify:search:)%s$/i.test(template))return null;
 return externalUrl(template.replace('%s',/^steam:/i.test(template)?'730':'example'));
}
export function expandExternal(template,query){
 if(!templateExample(template))return null;
 if(!template.includes('%s'))return externalUrl(template);
 if(typeof query!=='string'||!query.trim())return null;
 try{return externalUrl(template.replace('%s',encodeURIComponent(query.trim())))}catch{return null}
}
export function approvedLaunch(app,url){
 if(!app.enabled||!approvedAppUrl(app))return false;
 if(!app.url.includes('%s'))return app.url===url;
 const prefix=app.url.slice(0,-2);if(!url.startsWith(prefix))return false;
 try{return expandExternal(app.url,decodeURIComponent(url.slice(prefix.length)))===url;}catch{return false;}
}
import {preferenceBoost} from './launcher-preferences.mjs';
export function resolve(input,{actions=[],preferredAction,pinned=[],bookmarks=[],folders=[],providerResults=[],topSites=[],usage={},protocolApps=[],history=[],queryHash='',now=Date.now()}={}) {
  const q=input.trim(); if(!q)return [];
  const lower=q.toLowerCase(), split=q.match(/^@?([^\s]+)\s+(.+)$/);
  const explicit=split&&actions.find(a=>parseAliases(a.alias).includes(split[1].toLowerCase()));
  const results=[];
  function search(a,query,score) {
    if(!a||!query)return;
    const url=httpUrl(a.template.replaceAll('%s',encodeURIComponent(query)));
    if(url)results.push({kind:'search',id:a.id,title:a.name+' · '+query,detail:url,url,score});
  }
  const app=split&&protocolApps.find(a=>a.enabled&&approvedAppUrl(a)&&a.alias.toLowerCase()===split[1].toLowerCase()&&a.url.includes('%s'));
  if(app){const url=expandExternal(app.url,split[2]);return url?[{kind:'external',id:app.id,title:app.title+' · '+split[2],detail:url,url,score:1000}]:[];}
  if(explicit){search(explicit,split[2].trim(),1000);return results;}


  for(const a of protocolApps){if(a.enabled&&approvedAppUrl(a)&&(a.alias.toLowerCase().startsWith(lower)||a.title.toLowerCase().includes(lower)))results.push(a.url.includes('%s')?{kind:'alias',id:a.id,title:a.title,detail:'Type a parameter after '+a.alias,fill:a.alias+' ',score:960}:{kind:'external',id:a.id,title:a.title,detail:a.url,url:a.url,score:960});}
  const direct=httpUrl(q)||(/^[\w-]+(?:\.[\w-]+)+(?:[/:?#][^\s]*)?$/.test(q)&&!/^\d+(?:\.\d+)+$/.test(q)?httpUrl('https://'+q):null);
  if(direct)results.push({kind:'url',id:direct,title:'Open website',detail:direct,url:direct,score:900});
  const matchedSites=new Map(),canonicalSites=new Map();
  for(const [kind,sites,base] of [['pinned',pinned,140],['bookmark',bookmarks,100],['frequent',topSites,80]]) {
    for(const s of sites) {
      const url=httpUrl(s.url); if(!url)continue;
      const title=s.title||url;
      if(!canonicalSites.has(url))canonicalSites.set(url,{kind,id:url,title,detail:url,url,score:base+(title.toLowerCase().startsWith(lower)?19:0)});
      if((title+' '+url).toLowerCase().includes(lower))matchedSites.set(url,canonicalSites.get(url));
    }
  }
  results.push(...matchedSites.values(),...providerResults);
  for(const f of folders){if((f.title+' '+f.detail).toLowerCase().includes(lower))results.push({kind:'folder',id:'folder:'+f.id,folderId:f.id,title:f.title,detail:f.detail,score:105+(f.title.toLowerCase().startsWith(lower)?19:0)});}
  for(const a of actions){
    const prefix=lower.replace(/^@/,'');
    const aliases=parseAliases(a.alias);const match=aliases.find(x=>x===prefix)||aliases.find(x=>x.startsWith(prefix));
    if(prefix&&match)results.push({kind:'alias',id:a.id,title:a.name,detail:'Type a query after '+match,fill:match+' ',score:800});
    if(a.pattern==='number'&&/^\d+$/.test(q))search(a,q,300);
    if(a.pattern==='ticket'&&/^[a-z]+-\d+$/i.test(q))search(a,q,300);
  }
  const preferred=actions.find(a=>a.id===preferredAction)||actions[0];
  search(preferred,q,60);
  for(const a of actions)if(a!==preferred&&a.pattern==='always')search(a,q,39);
  const rank=r=>r.score+Math.min(20,usage[r.id]||0)+preferenceBoost(r,history,queryHash,now);
  results.sort((a,b)=>rank(b)-rank(a));
  const seen=new Set();return results.filter(r=>{const key=r.url||r.fill||r.id;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,8);
}
