import {normalizeV3} from './storage-v3-normalize.mjs';
import {createV3Persistence} from './storage-v3-persistence.mjs';

export function createV3Storage(api,options={}){
 const sync=api.sync,local=api.local;
 const persistence=createV3Persistence(sync,options);
 async function readSyncedState(){
  const state=await persistence.readSyncedState();
  return state===null?null:normalizeV3(state);
 }
 async function loadState(){
  const state=await readSyncedState();
  return state===null?{state:normalizeV3({}),mode:'uninitialized'}:{state,mode:'sync'};
 }
 async function initialize(state={}){
  return persistence.initialize(normalizeV3(state));
 }
 async function saveState(state,baseline){
  if(!baseline)throw Error('Storage baseline required');
  return persistence.saveState(normalizeV3(state),normalizeV3(baseline));
 }
 async function storageUsage(){
  const result={sync:null,local:null,limit:sync.QUOTA_BYTES??102400};
  try{result.sync=await sync.getBytesInUse(null);}catch{}
  try{result.local=await local.getBytesInUse(null);}catch{}
  return result;
 }
 return {loadState,initialize,saveState,storageUsage,readSyncedState};
}
