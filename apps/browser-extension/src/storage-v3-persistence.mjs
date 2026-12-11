import {planStateChanges,readStateRecords} from './storage-v3-state.mjs';
import {PREFIX} from './storage-v3.mjs';

export const META=PREFIX+'meta';
const bytes=(key,value)=>new TextEncoder().encode(key+JSON.stringify(value)).length;

export function createV3Persistence(sync,{online=()=>globalThis.navigator?.onLine!==false}={}){
 let queue=Promise.resolve();
 const guard=()=>{if(!online())throw Error('Offline: changes are not saved');};
 const run=fn=>{const job=queue.then(fn);queue=job.catch(()=>{});return job;};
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
   const combined={...existing,...set};
   if(Object.keys(combined).length>(sync.MAX_ITEMS??512)||
      Object.entries(combined).reduce((n,[k,v])=>n+bytes(k,v),0)>(sync.QUOTA_BYTES??102400)||
      Object.entries(set).some(([k,v])=>bytes(k,v)>(sync.QUOTA_BYTES_PER_ITEM??8192)))
    throw Error('Sync quota exceeded');
   guard();
   if(Object.keys(set).length)await sync.set(set);
   if(remove.length){guard();await sync.remove(remove);}
   return 'sync';
  });
 }
 return {readSyncedState,saveState};
}
