import {httpUrl} from './launcher.mjs';
export function bookmarkFolders(tree){
 const result=[];
 function walk(nodes,path=[]){for(const n of nodes||[]){if(n.url)continue;const names=n.id==='0'?path:[...path,n.title||'Folder'];if(n.id!=='0'&&!n.unmodifiable)result.push({id:n.id,label:names.join(' / ')});if(!n.unmodifiable)walk(n.children,names);}}
 walk(tree);return result;
}
export function matchingBookmarks(tree,url){
 const result=[],target=httpUrl(url);if(!target)return result;
 function walk(nodes){for(const n of nodes||[]){if(n.url&&httpUrl(n.url)===target)result.push(n);walk(n.children);}}walk(tree);return result;
}
export function createBookmarkEditor({api,el,getTree,refresh,onRename=()=>{}}){
 return function edit(site,onDone=()=>{}){
  const dialog=el('dialog','native-manager bookmark-editor'),form=el('form'),title=el('h2','','Save bookmark'),error=el('p','muted');
  const matches=matchingBookmarks(getTree(),site.url),folders=bookmarkFolders(getTree());
  const existing=el('select'),name=el('input'),url=el('input'),folder=el('select'),newFolder=el('input');
  function option(select,value,label){const o=el('option','',label);o.value=value;select.append(o);}
  option(existing,'','Create new bookmark');for(const n of matches)option(existing,n.id,n.title+' · '+(folders.find(f=>f.id===n.parentId)?.label||'Folder'));
  for(const f of folders)option(folder,f.id,f.label);
  const refreshChoices=[];
  function field(label,input){
   const l=el(input.tagName==='SELECT'?'div':'label','field');l.append(el('span','',label));
   if(input.tagName!=='SELECT'){l.append(input);form.append(l);return;}
   const wrap=el('div','bookmark-choice'),trigger=el('button','bookmark-choice-trigger'),caption=el('span'),chevron=el('span','','⌄'),options=el('div','bookmark-choice-options');
   trigger.type='button';trigger.setAttribute('aria-label',label);trigger.setAttribute('aria-expanded','false');trigger.append(caption,chevron);options.hidden=true;input.hidden=true;
   const close=()=>{options.hidden=true;trigger.setAttribute('aria-expanded','false');};
   const sync=()=>{caption.textContent=input.selectedOptions[0]?.textContent||'Choose '+label.toLowerCase();for(const b of options.children)b.setAttribute('aria-pressed',String(b.dataset.value===input.value));};
   for(const o of input.options){const b=el('button','bookmark-choice-option');b.type='button';b.dataset.value=o.value;
    if(input===folder){const icon=el('span');icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 6h7l2 3h9v11H3z"/></svg>';icon.setAttribute('aria-hidden','true');b.append(icon);}
    b.append(el('span','',o.textContent));b.onclick=()=>{input.value=o.value;input.dispatchEvent(new Event('change'));sync();close();trigger.focus();};options.append(b);
   }
   trigger.onclick=()=>{options.hidden=!options.hidden;trigger.setAttribute('aria-expanded',String(!options.hidden));if(!options.hidden)options.querySelector('[aria-pressed=true]')?.focus();};
   wrap.addEventListener('keydown',e=>{if(e.key==='Escape'&&!options.hidden){e.preventDefault();e.stopPropagation();close();trigger.focus();}});
   input.addEventListener('change',sync);refreshChoices.push(sync);wrap.append(input,trigger,options);l.append(wrap);form.append(l);sync();
  }
  name.required=true;url.required=true;url.type='url';newFolder.placeholder='Optional new subfolder';
  const remove=el('button','subtle','Delete bookmark'),cancel=el('button','subtle','Cancel'),save=el('button','primary','Save bookmark');
  remove.type=cancel.type='button';save.type='submit';
  function select(){const n=matches.find(n=>n.id===existing.value);name.value=n?.title||site.title||site.url;url.value=n?.url||site.url;folder.value=n?.parentId||folders[0]?.id||'';remove.hidden=!n;save.textContent=n?'Save changes':'Save bookmark';refreshChoices.forEach(fn=>fn());}
  form.append(title);if(matches.length)field('Bookmark',existing);field('Name',name);field('URL',url);field('Folder',folder);field('New folder',newFolder);form.append(error);
  const footer=el('div','native-footer');footer.append(remove,cancel,save);form.append(footer);dialog.append(form);document.body.append(dialog);
  existing.onchange=select;existing.value=matches[0]?.id||'';select();
  let busy=false;
  async function run(fn){if(busy)return;busy=true;save.disabled=remove.disabled=cancel.disabled=true;error.textContent='';try{await fn();await refresh();dialog.close();onDone();}catch(e){error.textContent=e.message||String(e);}finally{busy=false;save.disabled=remove.disabled=cancel.disabled=false;}}
  form.onsubmit=e=>{e.preventDefault();run(async()=>{const valid=httpUrl(url.value);if(!valid||!name.value.trim())throw Error('Provide a name and HTTP(S) URL.');let parentId=folder.value;if(!folders.some(f=>f.id===parentId))throw Error('Choose a writable folder.');if(newFolder.value.trim())parentId=(await api.create({parentId,title:newFolder.value.trim()})).id;const n=matches.find(n=>n.id===existing.value);if(n){await api.update(n.id,{title:name.value.trim(),url:valid});if(n.title!==name.value.trim())onRename(n,name.value.trim());if(n.parentId!==parentId)await api.move(n.id,{parentId});}else{if(matchingBookmarks(await api.getTree(),valid).some(n=>n.parentId===parentId))throw Error('This URL is already bookmarked in that folder.');await api.create({parentId,title:name.value.trim(),url:valid});}});};
  remove.onclick=()=>{const n=matches.find(n=>n.id===existing.value);if(n&&window.confirm('Delete this browser bookmark?'))run(()=>api.remove(n.id));};
  cancel.onclick=()=>dialog.close();dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 };
}
