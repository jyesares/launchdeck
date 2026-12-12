import {planStateChanges,readStateRecords} from './storage-v3-state.mjs';
import {PREFIX} from './storage-v3.mjs';

export const META=PREFIX+'meta';
const bytes=(key,value)=>new TextEncoder().encode(key+JSON.stringify(value)).length;

export function createV3Persistence(sync,{online=()=>globalThis.navigator?.onLine!==false}={}){
 let queue=Promise.resolve();
 const guard=()=>{if(!online())throw Error('Offline: changes are not saved');};
 const run=fn=>{const job=queue.then(fn);queue=job.catch(()=>{});return job;};
 function checkQuota(existing,set){
  const combined={...existing,...set};
  if(Object.keys(combined).length>(sync.MAX_ITEMS??512)||
     Object.entries(combined).reduce((n,[k,v])=>n+bytes(k,v),0)>(sync.QUOTA_BYTES??102400)||
     Object.entries(set).some(([k,v])=>bytes(k,v)>(sync.QUOTA_BYTES_PER_ITEM??8192)))
   throw Error('Sync quota exceeded');
 }
 function initialize(state){
  return run(async()=>{
   guard();
   const existing=await sync.get(null);
   if(Object.keys(existing).some(key=>key.startsWith(PREFIX)))throw Error('Storage v3 already exists or is incomplete');
   const {set}=planStateChanges({},state,existing);
   set[META]={version:3};
   checkQuota(existing,set);
   guard();
   await sync.set(set);
   return 'sync';
  });
 }
 async function readSyncedState(){
  const records=await sync.get(null);
  return records[META]?.version===3?readStateRecords(records):null;
 }
 function saveState(state,baseline){
  return run(async()=>{
   guard();
   const existing=await sync.get(null);
   if(existing[META]?.version!==3)throw Error('Storage v3 is not initialized');
   if(!baseline)throw Error('Storage baseline required');
   const {set,remove}=planStateChanges(baseline,state,existing);
   checkQuota(existing,set);
   guard();
   let attempted=false;
   try{
    if(Object.keys(set).length){attempted=true;await sync.set(set);}
    if(remove.length){guard();attempted=true;await sync.remove(remove);}
   }catch(cause){
    if(!attempted)throw cause;
    const error=new Error('Sync write failed; reload and reconcile before retrying',{cause});
    error.code='SYNC_WRITE_UNCERTAIN';
    try{error.syncedState=await readSyncedState();}catch{}
    throw error;
   }
   return 'sync';
  });
 }
 return {initialize,readSyncedState,saveState};
}
