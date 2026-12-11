import {recordKey} from './storage-v3.mjs';
import {assignRanks,sortRanked,settingsDelta} from './storage-order.mjs';
const groups=['notes','tasks','pinned','actions','widgetData'];
const identity=(group,item)=>item.id??(group==='pinned'?item.url:undefined);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function planStateChanges(before,after,existing){
 const set={},remove=[];
 for(const group of groups){
  const old=new Map((before[group]??[]).map(item=>[identity(group,item),item]));
  const next=new Map((after[group]??[]).map(item=>[identity(group,item),item]));
  const previous=Object.fromEntries([...old.keys()].map(id=>[id,existing[recordKey(group,id)]?.r]));
  const ranks=assignRanks([...next.keys()],previous);
  for(const id of old.keys())if(!next.has(id))remove.push(recordKey(group,id));
  for(const [id,item] of next){
   const key=recordKey(group,id),remote=existing[key];
   if(old.has(id)&&!remote)continue;
   if(!old.has(id)&&remote)throw Error('Record already exists');
   const changed=!old.has(id)||!equal(old.get(id),item);
   const moved=remote?.r!==ranks[id];
   if(changed||moved)set[key]={r:ranks[id],v:changed?item:remote.v};
  }
 }
 for(const [key,value] of Object.entries(settingsDelta(before,after)))set['ld3.s.'+key]=value;
 return {set,remove};
}
export function readStateRecords(records){
 const state={};
 for(const group of groups){
  const prefix=recordKey(group,'_').slice(0,-1);
  state[group]=sortRanked(Object.entries(records).filter(([k])=>k.startsWith(prefix)).map(([k,value])=>({id:k,rank:value.r,value:value.v}))).map(item=>item.value);
 }
 for(const key of ['preferredAction','workspaces','layout'])if(Object.hasOwn(records,'ld3.s.'+key))state[key]=records['ld3.s.'+key];
 return state;
}
