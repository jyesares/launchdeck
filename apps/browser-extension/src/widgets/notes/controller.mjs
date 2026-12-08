import {createViewSelector,setViewSelector} from '../../ui/index.mjs';
import {bindNoteEditor} from './editor.mjs';
import {openNoteDialog} from './launcher.mjs';
export function mountNotes({root,state,el,id,persist,getStorageMode}){
 const $=selector=>root.querySelector(selector);
 let activeNoteId=null,view='grid',editing=false,viewChanged=false;
 const host=$('.note-editor-host'),tabs=$('#note-tabs'),heading=$('.notes-heading'),newButton=$('#new-note');
 const collection=el('div','notes-collection');
 const modes=createViewSelector({value:view,onChange:mode=>{viewChanged=true;view=mode;chrome.storage.local.set({'launchdeck.notes.view':view}).catch(console.warn);render();}});
 const back=el('button','icon-button notes-back','←');back.type='button';back.title='Back to notes';back.setAttribute('aria-label','Back to notes');
 const expand=el('button','icon-button notes-expand','↗');expand.type='button';expand.title='Expand note';expand.setAttribute('aria-label','Expand note');
 heading.prepend(back);heading.insertBefore(modes,newButton);heading.append(expand);tabs.remove();host.before(collection);
 chrome.storage.local.get('launchdeck.notes.view').then(data=>{if(!viewChanged&&['grid','list'].includes(data['launchdeck.notes.view'])){view=data['launchdeck.notes.view'];if(!editing)render();}}).catch(console.warn);
 const ordered=()=>[...state.notes].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned));
 const activeNote=()=>state.notes.find(n=>n.id===activeNoteId);
 const editor=bindNoteEditor(host,{getNote:activeNote,persist,getStorageMode,onDelete:()=>{const note=activeNote();if(!note)return;if((note.body.trim()||note.title!=='Untitled')&&!window.confirm('Delete this note?'))return;editor.flush();state.notes.splice(state.notes.indexOf(note),1);editing=false;activeNoteId=null;render();persist();}});
 function render(){host.hidden=back.hidden=expand.hidden=!editing;collection.hidden=modes.hidden=newButton.hidden=editing;setViewSelector(modes,view);if(editing){editor.render();return;}collection.classList.toggle('notes-grid',view==='grid');collection.replaceChildren();for(const note of ordered()){const card=el('button','note-card');card.type='button';card.style.setProperty('--note-accent',/^#[0-9a-f]{6}$/i.test(note.color||'')?note.color:'#506580');const title=el('strong','note-card-title',note.title||'Untitled');if(note.pinned){const icon=el('span','note-card-pin');icon.innerHTML="<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m16 3 5 5-4 2-2 6-2 2-7-7 2-2 6-2 2-4zM9 15l-6 6\"/></svg>";icon.setAttribute('aria-label','Pinned');title.prepend(icon);}card.append(title,el('span','note-card-body',note.body||'Empty note'));card.onclick=()=>open(note.id);if(note.tags?.length){const labels=el('span','note-card-tags');for(const tag of note.tags)labels.append(el('span','note-tag',tag));card.append(labels);}collection.append(card);}if(!collection.children.length)collection.append(el('p','muted','Create a note to get started.'));}
 function open(noteId,focus=true){editor.flush();activeNoteId=noteId;editing=true;render();if(focus)editor.focus();}
 back.onclick=()=>{editor.flush();editing=false;render();};
 expand.onclick=()=>{const note=activeNote();if(!note)return;editor.flush();openNoteDialog({note,persist,getStorageMode,onClose:()=>editor.render()});};
 newButton.onclick=()=>{const note={id:id(),title:'Untitled',body:''};state.notes.push(note);open(note.id,false);persist();editor.focusTitle();};
 root.addEventListener('open-note',event=>{if(state.notes.some(n=>n.id===event.detail))open(event.detail,!root.hidden);});
 window.addEventListener('pagehide',()=>editor.flush());render();
}
