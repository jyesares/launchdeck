// A failed write freezes the session. Reconnection never replays a draft.
export function createWriteGate({online=()=>globalThis.navigator?.onLine!==false,initialized=true}={}){
 let blocked=!initialized,reason=blocked?'uninitialized':null;
 function freeze(value='failed'){blocked=true;reason=value;}
 function canWrite(){if(!online())freeze('offline');return !blocked;}
 async function write(operation){
  if(!canWrite())throw Error('Storage is read-only: '+reason);
  try{return await operation();}catch(error){freeze('failed');throw error;}
 }
 return {canWrite,freeze,write,get reason(){return reason;}};
}
