// Sparse ranks preserve ordering without a separate ID index.
const STEP=1024;
export function assignRanks(ids,previous={}){
 if(new Set(ids).size!==ids.length)throw Error('Duplicate record identity');
 const ranks={};let last=-Infinity;
 for(let i=0;i<ids.length;i++){
  const id=ids[i],old=Object.hasOwn(previous,id)?previous[id]:undefined;
  let next=Infinity;
  for(let j=i+1;j<ids.length;j++){const v=Object.hasOwn(previous,ids[j])?previous[ids[j]]:undefined;if(Number.isFinite(v)&&v>last){next=v;break;}}
  let rank;
  if(Number.isFinite(old)&&old>last&&old<next)rank=old;
  else if(Number.isFinite(last)&&Number.isFinite(next))rank=last+(next-last)/2;
  else if(Number.isFinite(last))rank=last+STEP;
  else if(Number.isFinite(next))rank=next-STEP;
  else rank=0;
  if(!Number.isFinite(rank)||rank<=last||rank>=next)return Object.fromEntries(ids.map((id,j)=>[id,j*STEP]));
  Object.defineProperty(ranks,id,{value:rank,enumerable:true});last=rank;
 }
 return ranks;
}
export function sortRanked(records){return [...records].sort((a,b)=>a.rank-b.rank||(a.id<b.id?-1:a.id>b.id?1:0));}
const settings=['preferredAction','workspaces','layout'];
export function settingsDelta(before,after){return Object.fromEntries(settings.filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k])).map(k=>[k,structuredClone(after[k]??null)]));}
