import {normalizeLayout,widgets} from './widget-layout.mjs';

export const MAX_DESKTOPS=20;
export function normalizeWorkspaces(raw,legacyLayout){
 const pages=[],ids=new Set(),assigned=new Set();
 const layout=normalizeLayout(legacyLayout);
 const source=Array.isArray(raw)&&raw.length?raw:[
 {id:'home',name:'Home',widgets:layout.filter(w=>!['notes','tasks'].includes(w.id))},
 {id:'workspace',name:'Workspace',widgets:layout.filter(w=>['notes','tasks'].includes(w.id))}
 ];
 for(const page of source){
  if(pages.length>=MAX_DESKTOPS||!page||typeof page.id!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(page.id)||ids.has(page.id))continue;
  ids.add(page.id);
  const items=[];
  for(const item of Array.isArray(page.widgets)?page.widgets:[]){
   const def=widgets.find(w=>w.id===item?.id);
   if(!def||assigned.has(def.id))continue;
   assigned.add(def.id);items.push({id:def.id,width:[1,2,3].includes(item.width)?item.width:def.width,hidden:item.hidden===true});
  }
  pages.push({id:page.id,name:typeof page.name==='string'&&page.name.trim()?page.name.trim().slice(0,40):'Desktop',widgets:items});
 }
 return pages.length?pages:normalizeWorkspaces(undefined,legacyLayout);
}
export function moveToDesktop(pages,widgetId,targetId){
 const next=normalizeWorkspaces(pages),target=next.find(p=>p.id===targetId);
 const source=next.find(p=>p.widgets.some(w=>w.id===widgetId));
 if(!target||!source||target===source)return next;
 const index=source.widgets.findIndex(w=>w.id===widgetId);
 target.widgets.push(source.widgets.splice(index,1)[0]);return next;
}
export function deleteDesktop(pages,id,targetId){
 const next=normalizeWorkspaces(pages),source=next.find(p=>p.id===id),target=next.find(p=>p.id===targetId);
 if(!source||!target||source===target||next.length===1)return next;
 target.widgets.push(...source.widgets);return next.filter(p=>p.id!==id);
}
export function availableWidgets(pages){
 const assigned=new Set(normalizeWorkspaces(pages).flatMap(p=>p.widgets.map(w=>w.id)));
 return widgets.filter(w=>!assigned.has(w.id));
}
