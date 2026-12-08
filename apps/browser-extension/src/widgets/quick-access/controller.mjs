export function createQuickAccess({$,state,el,safeUrl,shortcut,showModal,addPin,getTopSites,getBookmarkTree}){
 let collection='Pinned',path=[],list=false;
 const tabs=$('#qa-tabs'),crumb=$('#qa-path'),items=$('#qa-items');
 const button=(label,fn)=>{const b=el('button','subtle',label);b.type='button';b.onclick=fn;return b;};
 function render(){
  tabs.replaceChildren();crumb.replaceChildren();items.replaceChildren();
  for(const name of ['Pinned','Frequent','Bookmarks']){
   const b=button(name,()=>{collection=name;path=[];render();});b.setAttribute('aria-pressed',String(collection===name));tabs.append(b);
  }
  let nodes=collection==='Pinned'?state.pinned:collection==='Frequent'?getTopSites():getBookmarkTree().flatMap(n=>n.children||[]);
  if(collection==='Bookmarks'){
   crumb.append(button('Bookmarks',()=>{path=[];render();}));
   const valid=[];
   for(const id of path){const folder=nodes.find(n=>n.id===id&&!n.url);if(!folder)break;valid.push(id);nodes=folder.children||[];const target=[...valid];crumb.append(button(folder.title||'Folder',()=>{path=target;render();}));}
   path=valid;
  }
  items.classList.toggle('qa-list',list);
  for(const n of nodes){
   if(n.url){if(safeUrl(n.url))items.append(shortcut(n));}
   else if(collection==='Bookmarks'){const b=button('📁 '+(n.title||'Folder'),()=>{path.push(n.id);render();});b.classList.add('qa-folder');items.append(b);}
  }
  if(!items.children.length)items.append(el('p','empty','No links in this collection.'));
 }
 $('#qa-view').onclick=()=>{list=!list;$('#qa-view').textContent=list?'Grid':'List';render();};
 $('#add-pin').onclick=()=>showModal('Pin a site',[{key:'title',label:'Name'},{key:'url',label:'URL',placeholder:'https://example.com'}],addPin);
 return render;
}
