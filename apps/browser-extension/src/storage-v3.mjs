// Independent synchronized records; no local mirror or deletion history.
export const PREFIX='ld3.';
const groups={notes:'n',tasks:'t',pinned:'p',actions:'a',widgetData:'w'};
const bytes=(k,v)=>new TextEncoder().encode(k+JSON.stringify(v)).length;
export function recordKey(group,id){if(!Object.hasOwn(groups,group)||typeof id!=='string'||!id)throw Error('Invalid record identity');return PREFIX+groups[group]+'.'+encodeURIComponent(id);}
export function createRecordStore(sync,{online=()=>globalThis.navigator?.onLine!==false}={}){
 let queue=Promise.resolve();
 const run=fn=>{const job=queue.then(fn);queue=job.catch(()=>{});return job;};
 const guard=()=>{if(!online())throw Error('Offline: changes are not saved');};
 async function put(key,value,mode){return run(async()=>{guard();const all=await sync.get(null);const exists=Object.hasOwn(all,key);if(mode==='create'&&exists)throw Error('Record already exists');if(mode==='update'&&!exists)throw Error('Record no longer exists');const next={...all,[key]:value};if(bytes(key,value)>(sync.QUOTA_BYTES_PER_ITEM??8192)||Object.keys(next).length>(sync.MAX_ITEMS??512)||Object.entries(next).reduce((n,[k,v])=>n+bytes(k,v),0)>(sync.QUOTA_BYTES??102400))throw Error('Sync quota exceeded');guard();await sync.set({[key]:value});});}
 return {
 async list(group){const prefix=recordKey(group,'_').slice(0,-1);const all=await sync.get(null);return Object.entries(all).filter(([k])=>k.startsWith(prefix)).map(([k,value])=>({id:decodeURIComponent(k.slice(prefix.length)),value}));},
 create(group,id,value){return put(recordKey(group,id),value,'create');},
 update(group,id,value){return put(recordKey(group,id),value,'update');},
 remove(group,id){return run(async()=>{guard();await sync.remove(recordKey(group,id));});},
 async usage(){const all=await sync.get(null);return {bytes:Object.entries(all).reduce((n,[k,v])=>n+bytes(k,v),0),keys:Object.keys(all).length};}
 };
}
