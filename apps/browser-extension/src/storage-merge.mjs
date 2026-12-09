// Three-way merge: only locally changed records are applied to the latest available state.
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function mergeStateChanges(before,after,remote){
 const result=structuredClone(remote);
 for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
  if(equal(before[key],after[key]))continue;
  if(!['notes','tasks','actions','pinned','widgetData'].includes(key)){result[key]=structuredClone(after[key]);continue;}
  const identity=(item,index)=>String(item.id??item.url??index);
  const map=items=>new Map((items||[]).map((item,i)=>[identity(item,i),item]));
  const old=map(before[key]),next=map(after[key]),latest=map(remote[key]);
  for(const [id,item] of old)if(!next.has(id))latest.delete(id);
  // A record deleted remotely since the baseline must not be resurrected by a stale edit.
  for(const [id,item] of next)if(!old.has(id)||(latest.has(id)&&!equal(old.get(id),item)))latest.set(id,structuredClone(item));
  const oldOrder=[...old.keys()].filter(id=>next.has(id)),newOrder=[...next.keys()].filter(id=>old.has(id));
  const order=equal(oldOrder,newOrder)?[...latest.keys()]:[...next.keys(),...latest.keys()].filter((id,i,all)=>all.indexOf(id)===i);
  result[key]=order.filter(id=>latest.has(id)).map(id=>latest.get(id));
 }
 return result;
}
