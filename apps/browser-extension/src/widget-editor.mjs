import {widgets,normalizeLayout,moveWidget,updateWidget} from './widget-layout.mjs';
export function mountWidgets({getLayout,saveLayout}){
 const grid=document.querySelector('#widget-grid'),editor=document.querySelector('#widget-editor'),toggle=document.querySelector('#edit-layout');
 const nodes=new Map([...grid.children].map(node=>[node.dataset.widget,node]));
 let draft=null,drag=null,page='home';
 const belongs=w=>page==='workspace'?['notes','tasks'].includes(w.id):!['notes','tasks'].includes(w.id);
 const nav=document.createElement('nav');nav.setAttribute('aria-label','Desktops');nav.style.cssText='display:flex;gap:8px;align-items:center';
 const tabs=['home','workspace'].map(name=>{const b=document.createElement('button');b.type='button';b.className='subtle';b.textContent=name==='home'?'Home':'Workspace';b.onclick=()=>{draft=null;drag=null;page=name;render();};nav.append(b);return b;});
 document.querySelector('.topright').prepend(nav);
 const make=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 const button=(text,fn)=>{const b=make('button',text);b.type='button';b.className='subtle';b.addEventListener('click',fn);return b;};
 function apply(layout){
  for(const w of layout){const node=nodes.get(w.id);node.hidden=w.hidden||!belongs(w);node.style.setProperty('--widget-span',w.width);grid.append(node);}
  grid.classList.toggle('all-hidden',layout.filter(belongs).every(w=>w.hidden));
  // Match CSS grid's sparse placement; compact link-only rows, stretch panel rows.
  const rows=[];let used=0;
  for(const w of layout.filter(w=>!w.hidden&&belongs(w))){
   if(!rows.length||used+w.width>3){rows.push([]);used=0;}
   rows.at(-1).push(w);used+=w.width;
  }
  grid.style.setProperty('--widget-rows',rows.map(row=>row.every(w=>w.id==='pinned'||w.id==='frequent')?'minmax(0,max-content)':'minmax(0,1fr)').join(' ')||'minmax(0,1fr)');

 }
 function change(next,focusId,action){draft=next;render();if(focusId)editor.querySelector('[data-id="'+focusId+'"] [data-action="'+action+'"]')?.focus();}
 function render(){
  apply(draft??normalizeLayout(getLayout()));
  tabs.forEach((b,i)=>{const active=page===(i?'workspace':'home');b.setAttribute('aria-pressed',String(active));b.classList.toggle('active',active);});
  editor.hidden=!draft;toggle.setAttribute('aria-pressed',String(!!draft));toggle.textContent=draft?'Cancel customization':'Customize';
  editor.replaceChildren();if(!draft)return;
  const heading=make('div');heading.className='widget-editor-heading';heading.append(make('strong','Customize dashboard'),make('span','Drag rows to reorder, or use the arrow buttons. Changes are saved only with Done.'));
  const actions=make('div');actions.className='widget-editor-actions';
  actions.append(button('Reset',()=>change(normalizeLayout())),button('Cancel',close),button('Done',()=>{const next=draft;draft=null;saveLayout(next);render();toggle.focus();}));heading.append(actions);editor.append(heading);
  const list=make('div');list.className='widget-editor-list';
  for(const [i,w] of draft.entries()){
   const row=make('div');row.className='widget-editor-row';row.dataset.id=w.id;
   const handle=make('span','⠿');handle.className='widget-drag';handle.draggable=true;handle.title='Drag to reorder';
   handle.addEventListener('dragstart',e=>{drag=w.id;e.dataTransfer.setData('text/plain',w.id);e.dataTransfer.effectAllowed='move';});
   handle.addEventListener('dragend',()=>{drag=null;});
   row.addEventListener('dragover',e=>{if(drag){e.preventDefault();e.dataTransfer.dropEffect='move';}});
   row.addEventListener('drop',e=>{if(!drag)return;e.preventDefault();const from=drag;drag=null;change(moveWidget(draft,from,w.id));});
   const label=make('label'),check=make('input');check.type='checkbox';check.checked=!w.hidden;check.dataset.action='visible';check.addEventListener('change',()=>change(updateWidget(draft,w.id,{hidden:!check.checked}),w.id,'visible'));label.append(check,make('span',widgets.find(x=>x.id===w.id).label));
   const size=make('select');size.dataset.action='size';size.setAttribute('aria-label','Width of '+label.textContent);for(const [v,t] of [[1,'1/3'],[2,'2/3'],[3,'Full']]){const opt=make('option',t);opt.value=v;size.append(opt);}size.value=w.width;size.addEventListener('change',()=>change(updateWidget(draft,w.id,{width:Number(size.value)}),w.id,'size'));
   const up=button('↑',()=>change(moveWidget(draft,w.id,draft[i-1].id),w.id,'up')),down=button('↓',()=>change(moveWidget(draft,w.id,draft[i+1].id),w.id,'down'));up.disabled=i===0;down.disabled=i===draft.length-1;up.dataset.action='up';down.dataset.action='down';up.setAttribute('aria-label','Move '+label.textContent+' up');down.setAttribute('aria-label','Move '+label.textContent+' down');
   row.append(handle,label,size,up,down);list.append(row);
  }
  editor.append(list);
 }
 function close(){draft=null;drag=null;render();toggle.focus();}
 toggle.addEventListener('click',()=>{if(draft)close();else{draft=normalizeLayout(getLayout());render();}});
 editor.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
 render();
}
