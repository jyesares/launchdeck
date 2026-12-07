const validId=id=>typeof id==='string'&&/^[a-z][a-z0-9-]{0,39}$/.test(id);
const limit=16384;
function copy(value){
 const raw=JSON.stringify(value);
 if(raw===undefined||new TextEncoder().encode(raw).length>limit)throw Error('Invalid or oversized widget data');
 return JSON.parse(raw);
}
export function normalizeWidgetData(raw){
 const result=[];
 for(const item of Array.isArray(raw)?raw:[]){
  if(!validId(item?.id)||result.some(x=>x.id===item.id))continue;
  try{result.push({id:item.id,value:copy(item.value)});}catch{}
 }
 return result;
}
export function createWidgetData(state,id,persist){
 if(!validId(id))throw Error('Invalid widget ID');
 return {
  get(fallback=null){const entry=state.widgetData?.find(x=>x.id===id);return copy(entry?entry.value:fallback);},
  async set(value){const next=copy(value);state.widgetData=[...(state.widgetData??[]).filter(x=>x.id!==id),{id,value:next}];return persist();},
  async clear(){state.widgetData=(state.widgetData??[]).filter(x=>x.id!==id);return persist();}
 };
}
