import {normalizeWidgetData} from './widget-data.mjs';
import {normalizeWorkspaces} from './workspaces.mjs';
import {normalizeLayout} from './widget-layout.mjs';
import {normalizeRetention} from './widgets/notes/model.mjs';
const KEY = 'launchdeck.v1';

const DEFAULT_ACTIONS = [
  { id: 'google', name: 'Google', alias: 'g', template: 'https://www.google.com/search?q=%s' },
  { id: 'github', name: 'GitHub', alias: 'gh', template: 'https://github.com/search?q=%s' },
  { id: 'npm', name: 'npm', alias: 'npm', template: 'https://www.npmjs.com/search?q=%s' },
];

export function normalize(raw) {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    pinned: Array.isArray(obj.pinned) ? obj.pinned.filter(p => p && typeof p.url === 'string').slice(0, 60) : [],
    notes: Array.isArray(obj.notes) ? obj.notes.filter(n => n && typeof n.id === 'string' && typeof n.title === 'string' && typeof n.body === 'string') : typeof obj.note === 'string' && obj.note.length ? [{id:'legacy-note',title:'Quick note',body:obj.note}] : [],
    tasks: Array.isArray(obj.tasks) ? obj.tasks.filter(t => t && typeof t.title === 'string').slice(0, 200) : [],
    actions: Array.isArray(obj.actions) && obj.actions.length ? obj.actions.filter(a => a && typeof a.template === 'string') : DEFAULT_ACTIONS.map(a => ({ ...a })),
    layout: normalizeLayout(obj.layout),
    ...(Array.isArray(obj.workspaces)?{workspaces:normalizeWorkspaces(obj.workspaces,obj.layout)}:{}),
    ...(Array.isArray(obj.widgetData)?{widgetData:normalizeWidgetData(obj.widgetData)}:{}),
    noteTrashRetention: normalizeRetention(obj.noteTrashRetention),
    preferredAction: typeof obj.preferredAction === 'string' ? obj.preferredAction : 'google',
  };
}


export const PREFIX='launchdeck.v2.';
export const META=PREFIX+'meta';
export const BACKUP=PREFIX+'backup';
export const PENDING=PREFIX+'pending';
const groups=['pinned','notes','tasks','actions','widgetData'];
export const bytes=(key,value)=>new TextEncoder().encode(key+JSON.stringify(value)).length;
export function encode(state){
  const data=normalize(state), records={}, order={};
  for(const group of groups){
    order[group]=[];
    for(const [index,item] of (data[group]??[]).entries()){
      const key=PREFIX+group+'.'+encodeURIComponent(String(item.id??index));
      if(Object.hasOwn(records,key))throw Error('Duplicate record ID');
      const raw=JSON.stringify(item);
      const keys=[];
      // Split by Unicode code point; conservative limit also covers JSON escaping.
      let part='',size=0;
      const flush=()=>{const k=key+'.'+keys.length;records[k]=part;keys.push(k);part='';size=0;};
      for(const char of raw){const n=new TextEncoder().encode(JSON.stringify(char).slice(1,-1)).length;if(size+n>6000)flush();part+=char;size+=n;}
      if(part||!keys.length)flush();
      order[group].push(keys);
    }
  }
  // Order metadata can itself exceed a single item; split by collection and page.
  const meta={version:2,noteTrashRetention:data.noteTrashRetention,preferredAction:data.preferredAction,layout:data.layout,...(data.workspaces?{workspaces:data.workspaces}:{}),pages:{}};
  for(const group of groups){
    let page=[],i=0;
    const flush=()=>{records[PREFIX+'order.'+group+'.'+i++]=page;page=[];};
    for(const keys of order[group]){if(bytes(PREFIX+'order.'+group+'.'+i,[...page,keys])>8192&&page.length)flush();page.push(keys);}
    if(page.length)flush();meta.pages[group]=i;
  }
  records[META]=meta;return records;
}
export function decode(records){
  const meta=records[META];if(meta?.version!==2)throw Error('Missing storage metadata');
  const state={noteTrashRetention:meta.noteTrashRetention,preferredAction:meta.preferredAction,layout:meta.layout,workspaces:meta.workspaces};
  for(const group of groups){
    if(group==='widgetData'&&!meta.pages[group])continue;
    state[group]=[];
    for(let i=0;i<meta.pages[group];i++){
      const page=records[PREFIX+'order.'+group+'.'+i];if(!Array.isArray(page))throw Error('Missing order page');
      for(const keys of page){
        if(!keys.every(k=>typeof records[k]==='string'))throw Error('Missing record chunk');
        state[group].push(JSON.parse(keys.map(k=>records[k]).join('')));
      }
    }
  }
  return normalize(state);
}
export function plan(records,existing,limits={total:102400,item:8192,keys:512}){
  const foreign=Object.fromEntries(Object.entries(existing).filter(([k])=>!k.startsWith(PREFIX)));
  const combined={...foreign,...records};
  if(Object.keys(combined).length>limits.keys||Object.entries(combined).reduce((n,[k,v])=>n+bytes(k,v),0)>limits.total||Object.entries(records).some(([k,v])=>bytes(k,v)>limits.item))throw Error('Sync quota exceeded');
  return {set:Object.fromEntries(Object.entries(records).filter(([k,v])=>JSON.stringify(existing[k])!==JSON.stringify(v))),remove:Object.keys(existing).filter(k=>k.startsWith(PREFIX)&&!Object.hasOwn(records,k))};
}
export function createStorage(api){
  const local=api.local,sync=api.sync;
  async function saveState(state){
    const data=normalize(state);
    try{await local.set({[BACKUP]:data,[PENDING]:true});}catch{return 'memory';}
    try{
      const records=encode(data),existing=await sync.get(null);
      const limits={total:sync.QUOTA_BYTES??102400,item:sync.QUOTA_BYTES_PER_ITEM??8192,keys:sync.MAX_ITEMS??512};
      const changes=plan(records,existing,limits);
      if(Object.keys(changes.set).length)await sync.set(changes.set);
      if(changes.remove.length)await sync.remove(changes.remove);
      // Retain legacy local data for recovery; release the old sync key only after v2 succeeds.
      if(Object.hasOwn(existing,KEY))await sync.remove(KEY);
      await local.remove(PENDING);return 'sync';
    }catch(error){console.warn('Sync unavailable; local backup retained',error);return 'local';}
  }
  async function loadState(){
    let l={};try{l=await local.get([BACKUP,PENDING,KEY,KEY+'.fallback']);}catch{}
    if(l[PENDING]&&l[BACKUP])return {state:normalize(l[BACKUP]),mode:'local'};
    if(!l[BACKUP]&&l[KEY+'.fallback']&&l[KEY]){const state=normalize(l[KEY]);return {state,mode:await saveState(state)};}
    try{
      const s=await sync.get(null);
      if(s[META]){
        const state=decode(s);try{await local.set({[BACKUP]:state});}catch{}
        return {state,mode:'sync'};
      }
      const state=normalize(l[BACKUP]??s[KEY]??l[KEY]);
      return {state,mode:await saveState(state)};
    }catch{
      const backup=l[BACKUP]??l[KEY];return {state:normalize(backup),mode:backup?'local':'memory'};
    }
  }
  async function storageUsage(){
    const result={sync:null,local:null,limit:sync.QUOTA_BYTES??102400};
    try{result.sync=await sync.getBytesInUse(null);}catch{}
    try{result.local=await local.getBytesInUse(null);}catch{}
    return result;
  }
  return {loadState,saveState,storageUsage};
}
