import {dragPreview} from './drag-preview.mjs';
import {widgets} from './widget-layout.mjs';
import {normalizeWorkspaces,moveToDesktop,deleteDesktop,availableWidgets,MAX_DESKTOPS} from './workspaces.mjs';
export function mountWidgets({getWorkspaces,saveWorkspaces}){
 const grid=document.querySelector('#widget-grid'),editor=document.querySelector('#widget-editor'),toggle=document.querySelector('#edit-layout');
 const nodes=new Map([...grid.children].map(node=>[node.dataset.widget,node]));
 let draft=null,drag=null,dragOrder=null,page='home',catalogOpen=false;
 const pages=()=>draft??getWorkspaces();
 const current=()=>pages().find(p=>p.id===page)??pages()[0];
 const nav=document.createElement('nav');nav.setAttribute('aria-label','Desktops');nav.className='desktop-nav';
 document.querySelector('#desktop-slot').append(nav);
 const make=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 const button=(text,fn)=>{const b=make('button',text);b.type='button';b.className='subtle';b.addEventListener('click',fn);return b;};
 function apply(layout){
  for(const node of nodes.values())node.hidden=true;
  for(const w of layout){const node=nodes.get(w.id);if(!node)continue;node.hidden=w.hidden;node.style.setProperty('--widget-span',w.width);grid.append(node);}
  grid.classList.toggle('all-hidden',layout.every(w=>w.hidden));
  // Match CSS grid's sparse placement; compact link-only rows, stretch panel rows.
  const rows=[];let used=0;
  for(const w of layout.filter(w=>!w.hidden)){
   if(!rows.length||used+w.width>3){rows.push([]);used=0;}
   rows.at(-1).push(w);used+=w.width;
  }
  grid.style.setProperty('--widget-rows',rows.map(row=>row.every(w=>w.id==='pinned'||w.id==='frequent')?'minmax(0,max-content)':'minmax(0,1fr)').join(' ')||'minmax(0,1fr)');

 }
 function positions(elements){return new Map([...elements].map(n=>[n.dataset.id??n.dataset.widget,n.getBoundingClientRect()]));}
 function animatePositions(elements,before){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const n of elements){
   const old=before.get(n.dataset.id??n.dataset.widget);if(!old||n.hidden)continue;
   n.getAnimations().forEach(a=>a.cancel());
   const now=n.getBoundingClientRect(),x=old.left-now.left,y=old.top-now.top;
   if(Math.abs(x)+Math.abs(y)>1)n.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}],{duration:180,easing:'cubic-bezier(.2,.8,.2,1)'});
  }
 }
 function previewOrder(list,next){
  const cards=[...list.children],before=positions(cards),gridBefore=positions(nodes.values());
  const byId=new Map(cards.map(n=>[n.dataset.id,n]));
  // Move siblings around the drag source, keeping the native drag node attached.
  const source=byId.get(drag),index=next.findIndex(w=>w.id===drag);
  for(const w of next.slice(0,index))list.insertBefore(byId.get(w.id),source);
  for(const w of next.slice(index+1))list.append(byId.get(w.id));
  apply(next);animatePositions(list.children,before);animatePositions(nodes.values(),gridBefore);
 }
 function change(next,focusId,action){current().widgets=next;render();if(focusId)editor.querySelector('[data-id="'+focusId+'"] [data-action="'+action+'"]')?.focus();}
 function switchPage(index,focus){
  const all=pages(),old=all.findIndex(p=>p.id===page);
  if(index===old)return;
  page=all[index].id;render();
  nav.querySelector('[data-nav="'+focus+'"]')?.focus();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   grid.getAnimations().forEach(a=>a.cancel());
   grid.animate([{opacity:.35,transform:'translateX('+(index>old?12:-12)+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:180,easing:'ease-out'});
  }
 }
 function overview(){
  const dialog=make('dialog');dialog.className='desktop-overview';
  const heading=make('div');heading.className='overview-heading';heading.append(make('h2','Your desktops'),button('Close',()=>dialog.close()));dialog.append(heading);
  const cards=make('div');cards.className='overview-grid';
  for(const [i,p] of pages().entries()){
   const card=button('',()=>{dialog.close();switchPage(i,'overview');});card.className='desktop-card';card.setAttribute('aria-pressed',String(p.id===page));
   const preview=make('div');preview.className='desktop-preview';
   for(const w of p.widgets.filter(w=>!w.hidden)){const tile=make('span',widgets.find(x=>x.id===w.id)?.label||w.id);tile.style.gridColumn='span '+w.width;preview.append(tile);}
   if(!preview.children.length){const empty=make('span','Empty');empty.style.gridColumn='1 / -1';preview.append(empty);}
   card.append(preview,make('span',p.name));cards.append(card);
  }
  dialog.append(cards);dialog.addEventListener('close',()=>{dialog.remove();nav.querySelector('[data-nav="overview"]')?.focus();});document.body.append(dialog);dialog.showModal();
 }
 function render(){
  page=current().id;
  apply(current().widgets);
  nav.replaceChildren();
  const all=pages(),index=all.findIndex(p=>p.id===page);
  const line=make('div');line.className='desktop-carousel';
  const prev=button('‹',()=>switchPage((index+all.length-1)%all.length,'prev')),next=button('›',()=>switchPage((index+1)%all.length,'next'));
  prev.dataset.nav='prev';next.dataset.nav='next';prev.setAttribute('aria-label','Previous desktop');next.setAttribute('aria-label','Next desktop');prev.disabled=next.disabled=all.length===1;
  const label=make('div');label.className='desktop-current';const count=make('small',(index+1)+' / '+all.length);const title=make('strong',current().name);title.className='desktop-name';title.title=current().name;label.append(count,title);line.append(prev,label,next);
  const dots=make('div');dots.className='desktop-dots';dots.setAttribute('aria-hidden','true');for(let i=0;i<Math.min(5,all.length);i++){const dot=make('span');dot.classList.toggle('active',i===Math.min(index,4));dots.append(dot);}
  const browse=button('▦ All desktops',overview);browse.dataset.nav='overview';nav.append(line,dots,browse);
  editor.hidden=!draft;toggle.setAttribute('aria-pressed',String(!!draft));toggle.textContent=draft?'Cancel customization':'Customize';
  const scroll=editor.querySelector('.editor-content')?.scrollTop??0;editor.replaceChildren();if(!draft)return;
  const content=make('div');content.className='editor-content';
  const heading=make('div');heading.className='widget-editor-heading';heading.append(make('strong','Customize'),make('span','Live preview · Save with Done'));
  const actions=make('div');actions.className='widget-editor-actions';
  actions.append(button('Cancel',close),button('Done',()=>{const next=draft;draft=null;saveWorkspaces(next);render();toggle.focus();}));actions.className='editor-footer';editor.append(heading,content);
  const controls=make('div');controls.className='editor-desktop';
  const name=make('input');name.value=current().name;name.maxLength=40;name.setAttribute('aria-label','Desktop name');
  name.oninput=()=>{current().name=name.value.trim()||'Desktop';const active=nav.querySelector('.desktop-name');if(active){active.textContent=current().name;active.title=current().name;}};
  const add=button('New desktop',()=>{if(draft.length>=MAX_DESKTOPS)return;page=crypto.randomUUID();draft.push({id:page,name:'Desktop '+(draft.length+1),widgets:[]});render();});add.disabled=draft.length>=MAX_DESKTOPS;
  const reorder=delta=>{const i=draft.findIndex(p=>p.id===page);if(!draft[i+delta])return;[draft[i],draft[i+delta]]=[draft[i+delta],draft[i]];render();};
  const left=button('← Previous position',()=>reorder(-1)),right=button('Next position →',()=>reorder(1));left.disabled=draft[0].id===page;right.disabled=draft.at(-1).id===page;
  const remove=button('Delete desktop…',()=>{
   const dialog=make('dialog');const title=make('h3','Delete '+current().name);dialog.append(title,make('p','Choose where to move its widgets.'));
   for(const target of draft.filter(p=>p.id!==page)){dialog.append(button('Move to '+target.name,()=>{draft=deleteDesktop(draft,page,target.id);page=target.id;dialog.close();render();}));}
   dialog.append(button('Cancel',()=>dialog.close()));dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
  });remove.disabled=draft.length<2;
  const desktopButtons=make('div');desktopButtons.className='editor-button-row';desktopButtons.append(add,remove);const orderButtons=make('div');orderButtons.className='editor-button-row';orderButtons.append(left,right);const orderLabel=make('div');orderLabel.className='editor-order-label';orderLabel.append(make('span','Reorder in carousel'),make('span',(index+1)+' of '+all.length));controls.append(make('strong','Desktop'),name,orderLabel,orderButtons,desktopButtons);content.append(controls);
  const catalog=make('div');catalog.className='editor-catalog';catalog.append(make('strong','Available widgets'));
  const available=availableWidgets(draft);
  for(const w of available){
   catalog.append(button('+ '+w.label,()=>{current().widgets.push({id:w.id,width:w.width,hidden:false});render();editor.querySelector('.editor-catalog-toggle')?.focus();}));
  }
  if(!available.length)catalog.append(make('p','All widgets are already in use. Remove a widget from its desktop to add it here.'));
  content.append(make('strong','Widgets on '+current().name));
  const list=make('div');list.className='widget-editor-list';
  for(const [i,w] of current().widgets.entries()){
   const row=make('div');row.className='widget-editor-row';row.dataset.id=w.id;
   const handle=make('span','⠿');handle.className='widget-drag';handle.draggable=true;handle.title='Drag to reorder';
   handle.addEventListener('dragstart',e=>{
    drag=w.id;dragOrder=[...current().widgets];e.dataTransfer.setData('text/plain',w.id);e.dataTransfer.effectAllowed='move';
    dragPreview(e,row,widgets.find(x=>x.id===w.id)?.label||w.id);
    row.classList.add('is-dragging');list.classList.add('is-sorting');
   });
   handle.addEventListener('dragend',()=>{if(!drag)return;drag=null;dragOrder=null;render();});
   row.addEventListener('dragover',e=>{
    if(!drag)return;e.preventDefault();e.dataTransfer.dropEffect='move';
    if(drag===w.id)return;
    const a=dragOrder.findIndex(x=>x.id===drag),b=dragOrder.findIndex(x=>x.id===w.id);
    const rect=row.getBoundingClientRect(),middle=rect.top+rect.height/2;
    if((a<b&&e.clientY<middle)||(a>b&&e.clientY>middle))return;
    const next=[...dragOrder];next.splice(b,0,next.splice(a,1)[0]);dragOrder=next;previewOrder(list,next);
   });
   const label=make('label'),check=make('input');check.type='checkbox';check.checked=!w.hidden;check.dataset.action='visible';check.addEventListener('change',()=>change(patch(w.id,{hidden:!check.checked}),w.id,'visible'));label.append(check,make('span',widgets.find(x=>x.id===w.id).label));
   const size=make('div');size.className='editor-sizes';size.setAttribute('role','group');size.setAttribute('aria-label','Width of '+label.textContent);for(const [v,t] of [[1,'1/3'],[2,'2/3'],[3,'Full']]){const choice=button('',()=>change(patch(w.id,{width:v}),w.id,'size-'+v));choice.dataset.action='size-'+v;choice.setAttribute('aria-pressed',String(w.width===v));choice.setAttribute('aria-label',t+' width for '+label.textContent);const diagram=make('span');diagram.className='size-diagram';const bar=make('span');bar.style.width=(v/3*100)+'%';diagram.append(bar);choice.append(diagram,make('span',t));size.append(choice);}
   const up=button('↑',()=>change(move(w.id,current().widgets[i-1].id),w.id,'up')),down=button('↓',()=>change(move(w.id,current().widgets[i+1].id),w.id,'down'));up.disabled=i===0;down.disabled=i===current().widgets.length-1;up.dataset.action='up';down.dataset.action='down';up.setAttribute('aria-label','Move '+label.textContent+' up');down.setAttribute('aria-label','Move '+label.textContent+' down');
   const target=button('Move to…',()=>{
    const dialog=make('dialog');dialog.className='widget-destination';dialog.setAttribute('aria-label','Move '+label.textContent);
    dialog.append(make('h2','Move '+label.textContent),make('p','Choose a destination desktop.'));
    const destinations=make('div');destinations.className='destination-list';
    for(const p of draft.filter(p=>p.id!==page)){
     const choice=button(p.name,()=>{draft=moveToDesktop(draft,w.id,p.id);dialog.close();render();editor.querySelector('.editor-catalog-toggle')?.focus();});
     destinations.append(choice);
    }
    dialog.append(destinations,button('Cancel',()=>dialog.close()));dialog.addEventListener('close',()=>{dialog.remove();if(target.isConnected)target.focus();});document.body.append(dialog);dialog.showModal();
   });target.disabled=draft.length<2;target.setAttribute('aria-label','Move '+label.textContent+' to another desktop');
   const detach=button('Remove',()=>{current().widgets=current().widgets.filter(x=>x.id!==w.id);render();});detach.title='Remove from desktop; keep widget data';
   const top=make('div');top.className='editor-card-top';top.append(handle,label,up,down);const bottom=make('div');bottom.className='editor-card-bottom';bottom.append(target,detach);row.append(top,size,bottom);list.append(row);
  }
  list.addEventListener('dragenter',e=>{if(drag){e.preventDefault();e.dataTransfer.dropEffect='move';}});
  list.addEventListener('dragover',e=>{if(drag){e.preventDefault();e.dataTransfer.dropEffect='move';}});
  content.addEventListener('dragenter',e=>{if(drag){e.preventDefault();e.dataTransfer.dropEffect='move';}});
  content.addEventListener('dragover',e=>{if(drag){e.preventDefault();e.dataTransfer.dropEffect='move';}});
  content.addEventListener('drop',e=>{if(!drag)return;e.preventDefault();const next=dragOrder;drag=null;dragOrder=null;change(next);});
  list.addEventListener('drop',e=>{if(!drag)return;e.preventDefault();const next=dragOrder;drag=null;dragOrder=null;change(next);});
  if(!list.children.length)list.append(make('p','No widgets on this desktop.'));
  content.append(list);const catalogToggle=button(catalogOpen?'− Hide catalog':'+ Add widget ('+available.length+')',()=>{catalogOpen=!catalogOpen;render();editor.querySelector('.editor-catalog-toggle')?.focus();});catalogToggle.className='subtle editor-catalog-toggle';catalogToggle.setAttribute('aria-expanded',String(catalogOpen));content.append(catalogToggle);if(catalogOpen)content.append(catalog);editor.append(actions);content.scrollTop=scroll;
 }
 function move(from,to){const next=[...current().widgets],a=next.findIndex(w=>w.id===from),b=next.findIndex(w=>w.id===to);if(a>=0&&b>=0)next.splice(b,0,next.splice(a,1)[0]);return next;}
 function patch(id,values){return current().widgets.map(w=>w.id===id?{...w,...values}:w);}
 function close(){draft=null;drag=null;dragOrder=null;catalogOpen=false;render();toggle.focus();}
 toggle.addEventListener('click',()=>{if(draft)close();else{draft=normalizeWorkspaces(getWorkspaces());render();}});
 editor.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
 render();
}
