export const widgets=[{id:'pinned',label:'Pinned',width:3},{id:'frequent',label:'Frequently visited',width:3},{id:'bookmarks',label:'Bookmarks',width:1},{id:'notes',label:'Notes',width:1},{id:'tasks',label:'Tasks',width:1}];
export function normalizeLayout(raw){
 const result=[],seen=new Set();
 for(const item of Array.isArray(raw)?raw:[]){
  const def=widgets.find(w=>w.id===item?.id);
  if(!def||seen.has(def.id))continue;
  seen.add(def.id);result.push({id:def.id,width:[1,2,3].includes(item.width)?item.width:def.width,hidden:item.hidden===true});
 }
 for(const def of widgets)if(!seen.has(def.id))result.push({id:def.id,width:def.width,hidden:false});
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
