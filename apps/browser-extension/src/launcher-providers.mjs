// Optional synchronous search providers; results are data, never executable callbacks.
export function collectProviderResults(providers,query){
 const results=[];
 for(const provider of providers){
  try{
   const matches=provider.search(query);
   if(!Array.isArray(matches))continue;
   for(const item of matches.slice(0,8)){
    if(!item||typeof item.id!=='string'||!item.id||typeof item.title!=='string'||!item.title.trim())continue;
    results.push({kind:'widget',id:'widget:'+provider.id+':'+item.id,providerId:provider.id,targetId:item.id,label:provider.label,color:provider.color,title:item.title,detail:typeof item.detail==='string'?item.detail:'',score:Math.max(0,Math.min(180,Number.isFinite(item.score)?item.score:100))});
   }
  }catch(error){console.warn('Launcher provider failed:',provider.id,error);}
 }
 return results;
}
export function createLauncherProviders(definitions,context){
 const providers=[];
 for(const widget of definitions){
  if(!widget.launcher)continue;
  const provider=widget.launcher(context(widget));
  if(!provider||typeof provider.search!=='function'||typeof provider.open!=='function')throw new Error('Invalid launcher provider: '+widget.id);
  providers.push({id:widget.id,label:provider.label||widget.label,color:provider.color,search:provider.search,open:provider.open});
 }
 return {search:query=>collectProviderResults(providers,query),open(item){const provider=providers.find(p=>p.id===item.providerId);if(!provider||item.kind!=='widget')return false;provider.open(item.targetId);return true;}};
}
