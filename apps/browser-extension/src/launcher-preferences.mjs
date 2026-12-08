// Local-only, bounded preference history. No raw query text is stored.
export const HISTORY_KEY='launcherPreferences';
const DAY=86400000, LIMIT=300, TTL=90*DAY;
export async function queryKey(query){
 const normalized=query.trim().toLowerCase().replace(/\s+/g,' ');
 if(!normalized)return '';
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(normalized));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
export function candidateKey(item){
 if(item.kind==='search'&&item.score<300)return 'action:'+item.id;
 if(['pinned','bookmark','frequent'].includes(item.kind))return 'site:'+item.url;
 return null;
}
export function preferenceBoost(item,history,key,now=Date.now()){
 const target=candidateKey(item);if(!target||!key)return 0;
 const entry=history.find(e=>e.query===key&&e.target===target);
 if(!entry||now-entry.updated>TTL)return 0;
 return Math.min(140,Math.max(0,entry.weight)*Math.pow(.5,Math.max(0,now-entry.updated)/(14*DAY)));
}
export function recordChoice(history,key,item,now=Date.now()){
 const target=candidateKey(item);if(!target||!key)return history;
 const next=history.filter(e=>e&&typeof e.query==='string'&&typeof e.target==='string'&&Number.isFinite(e.weight)&&Number.isFinite(e.updated)&&now-e.updated<=TTL);
 const prior=next.find(e=>e.query===key&&e.target===target);
 const weight=Math.min(140,(prior?preferenceBoost(item,next,key,now):0)+22);
 return [{query:key,target,weight,updated:now},...next.filter(e=>e!==prior).sort((a,b)=>b.updated-a.updated)].slice(0,LIMIT);
}
