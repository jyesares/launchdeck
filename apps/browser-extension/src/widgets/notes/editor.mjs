import {createColorPicker} from '../../ui/index.mjs';
export function mountNoteEditor(host){
 host.classList.add('note-editor-host');
 host.innerHTML='<div class="note-toolbar"><input class="note-title" aria-label="Note title" placeholder="Untitled note"><button class="note-pin icon-button" type="button" aria-label="Pin note" title="Pin note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m16 3 5 5-4 2-2 6-2 2-7-7 2-2 6-2 2-4zM9 15l-6 6"/></svg></button><span class="note-color-slot"></span><button class="note-delete icon-button" type="button" aria-label="Delete note" title="Delete note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 10v7 M14 10v7"/></svg></button></div><textarea class="note-body" aria-label="Note content" placeholder="Capture a thought…"></textarea><div class="note-footer"><span class="note-status muted" aria-live="polite"></span><span class="note-count muted"></span></div>';
 return host;
}
export function bindNoteEditor(host,{getNote,persist,getStorageMode=()=> 'local',onTitle=()=>{},onMetadata=()=>{},onDelete}){
 const title=host.querySelector('.note-title'),body=host.querySelector('.note-body'),status=host.querySelector('.note-status'),count=host.querySelector('.note-count'),remove=host.querySelector('.note-delete');
 const pin=host.querySelector('.note-pin'),color=createColorPicker({compact:true,onChange:value=>{const note=getNote();if(!note)return;note.color=value;onMetadata();schedule();}});host.querySelector('.note-color-slot').replaceWith(color.root);
 let timer,revision=0;
 function updateCount(){const text=body.value.trim();count.textContent=text?text.split(/\s+/).length+' words':'';}
 function render(){const note=getNote();title.value=note?.title||'';body.value=note?.body||'';title.disabled=body.disabled=remove.disabled=!note;remove.hidden=!onDelete;pin.disabled=!note;color.setDisabled(!note);pin.setAttribute('aria-pressed',String(!!note?.pinned));color.setValue(note?.color||'#506580');body.placeholder=note?'Capture a thought…':'Create a note to get started.';status.textContent=note?'Autosave':'';updateCount();}
 async function flush(){if(!timer)return;clearTimeout(timer);timer=null;const current=++revision;try{await persist();if(current===revision)status.textContent=getStorageMode()==='memory'?'Not saved':'Saved';}catch{if(current===revision)status.textContent='Not saved';}}
 function schedule(){revision++;status.textContent='Saving…';clearTimeout(timer);timer=setTimeout(flush,350);}
 title.oninput=()=>{const note=getNote();if(!note)return;note.title=title.value;onTitle();schedule();};
 body.oninput=()=>{const note=getNote();if(!note)return;note.body=body.value;updateCount();schedule();};
 pin.onclick=()=>{const note=getNote();if(!note)return;note.pinned=!note.pinned;pin.setAttribute('aria-pressed',String(note.pinned));onMetadata();schedule();};

 remove.onclick=()=>onDelete?.();
 return {render,flush,focus:()=>body.focus(),focusTitle:()=>{title.focus();title.select();}};
}
