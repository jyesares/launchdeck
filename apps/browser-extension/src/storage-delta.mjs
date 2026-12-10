// Transitional adapter: derive explicit operations from UI snapshots, never replay unchanged records.
const groups=['notes','tasks','pinned','actions','widgetData'];
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
export function recordDelta(before,after){
 const ops=[];
 for(const group of groups){
  const map=items=>new Map((items??[]).map(item=>{const id=item.id??(group==='pinned'?item.url:undefined);if(typeof id!=='string'||!id)throw Error('Missing stable record identity');return [id,item];}));
  const old=map(before[group]),next=map(after[group]);
  for(const id of old.keys())if(!next.has(id))ops.push({type:'remove',group,id});
  for(const [id,value] of next)if(!old.has(id)||!equal(old.get(id),value))ops.push({type:old.has(id)?'update':'create',group,id,value:structuredClone(value)});
 }
 return ops;
}
