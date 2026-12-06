import {approvedAppUrl,templateExample,customStaticUrl} from './launcher.mjs';
export function normalizeApps(raw){
 if(!Array.isArray(raw))return [];
 const seen=new Set();
 return raw.slice(0,100).filter(a=>a&&typeof a.id==='string'&&/^[a-z0-9-]{1,80}$/.test(a.id)&&typeof a.title==='string'&&a.title.trim().length>0&&a.title.length<=100&&typeof a.alias==='string'&&/^[a-z0-9_-]{1,32}$/i.test(a.alias)&&(templateExample(a.url)||customStaticUrl(a.url))&&!seen.has(a.id)&&seen.add(a.id)).map(a=>({id:a.id,title:a.title.trim(),alias:a.alias.toLowerCase(),url:a.url,...(a.approvedUri===a.url?{approvedUri:a.url}:{}),enabled:a.enabled===true&&!!approvedAppUrl(a)}));
}
export function catalogApps(raw,removed=[]){
 const saved=normalizeApps(raw);
 return saved.filter(a=>!removed.includes(a.id));
}
