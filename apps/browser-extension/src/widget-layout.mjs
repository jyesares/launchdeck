import {widgets} from './widget-registry.mjs';
export {widgets};
export function normalizeLayout(raw){
 const result=[],seen=new Set();
 const source=Array.isArray(raw)?raw:[];
 const oldIds=new Set(['pinned','frequent','bookmarks']);
 const old=source.filter(w=>oldIds.has(w?.id));
 const chosen=old.find(w=>!w.hidden)??old[0];
 const existing=source.some(w=>w?.id==='quick-access');
 for(const item of source.flatMap(w=>!oldIds.has(w?.id)?[w]:!existing&&w===chosen?[{...w,id:'quick-access'}]:[])){
  const def=widgets.find(w=>w.id===item?.id);
  if(!def||seen.has(def.id))continue;
  seen.add(def.id);result.push({id:def.id,width:[1,2,3].includes(item.width)?item.width:def.width,hidden:item.hidden===true});
 }
 for(const def of widgets)if(def.legacy&&!seen.has(def.id))result.push({id:def.id,width:def.width,hidden:false});
 return result;
}
export function moveWidget(layout,from,to){
 const next=normalizeLayout(layout),a=next.findIndex(w=>w.id===from),b=next.findIndex(w=>w.id===to);
 if(a<0||b<0||a===b)return next;
 next.splice(b,0,next.splice(a,1)[0]);return next;
}
export function updateWidget(layout,id,patch){
 return normalizeLayout(normalizeLayout(layout).map(w=>w.id===id?{...w,...patch,id}:w));
}
