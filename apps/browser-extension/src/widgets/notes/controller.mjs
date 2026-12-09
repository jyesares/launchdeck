import {confirmDeleteNote} from './confirm-delete.mjs';
import {pointerDrag} from '../../drag-preview.mjs';
import {renderMarkdown} from './markdown.mjs';
import {noteCollection,changeNote,reorderNotes,deleteNote} from './model.mjs';
import {createViewSelector,setViewSelector,iconMarkup,createCollectionTabs,createHoverPreview,createActionMenu} from '../../ui/index.mjs';
import {bindNoteEditor} from './editor.mjs';
import {openNoteDialog} from './launcher.mjs';
export function mountNotes({root,state,el,id,persist,getStorageMode}){
 const $=selector=>root.querySelector(selector);
 const hover=createHoverPreview();
 function preview(note){const content=el('div','note-hover-content'),header=el('div','note-hover-heading'),title=el('strong','',note.title||'Untitled'),body=el('div','note-preview note-hover-body');header.style.setProperty('--note-accent',/^#[0-9a-f]{6}$/i.test(note.color||'')?note.color:'#506580');header.append(title);content.append(header);renderMarkdown(body,note.body||'Empty note');content.append(body);if(note.tags?.length){const tags=el('div','note-card-tags');for(const tag of note.tags)tags.append(el('span','note-tag',tag));content.append(tags);}return content;}
 let activeNoteId=null,view='grid',editing=false,viewChanged=false,section='active';
 const host=$('.note-editor-host'),tabs=$('#note-tabs'),heading=$('.notes-heading'),newButton=$('#new-note');
 const collection=el('div','notes-collection'),sectionTabs=createCollectionTabs([{value:'active',label:'Notes',icon:'note'},{value:'archive',label:'Archive',icon:'archive'}],{value:section,label:'Note collections',onChange:value=>{section=value;render();}}),sections=sectionTabs.root;
 const modes=createViewSelector({value:view,onChange:mode=>{viewChanged=true;view=mode;chrome.storage.local.set({'launchdeck.notes.view':view}).catch(console.warn);render();}});
 const back=el('button','icon-button notes-back','←');back.innerHTML=iconMarkup('arrow-left');back.type='button';back.title='Back to notes';back.setAttribute('aria-label','Back to notes');
 const expand=el('button','icon-button notes-expand','↗');expand.innerHTML=iconMarkup('maximize');expand.type='button';expand.title='Expand note';expand.setAttribute('aria-label','Expand note');
 heading.prepend(back);heading.insertBefore(modes,newButton);heading.append(expand);tabs.remove();host.before(sections,collection);collection.addEventListener('scroll',hover.hide,{passive:true});
 chrome.storage.local.get('launchdeck.notes.view').then(data=>{if(!viewChanged&&['grid','list'].includes(data['launchdeck.notes.view'])){view=data['launchdeck.notes.view'];if(!editing)render();}}).catch(console.warn);
 const ordered=()=>state.notes.filter(n=>noteCollection(n)===section).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned));
 let dragging=false;
 function bindSort(card,note){card.dataset.noteId=note.id;card.dataset.pinned=String(!!note.pinned);let last=0;const cards=()=>[...collection.querySelectorAll('.note-card:not(.pointer-drag-ghost)')];pointerDrag(card,card,{start(){dragging=true;hover.hide();card.classList.add('note-drag-source');last=0;},move(event,hit){hover.hide();const target=hit?.closest('.note-card');if(!target||target===card||target.parentElement!==collection||target.dataset.pinned!==card.dataset.pinned||performance.now()-last<190)return;last=performance.now();const before=new Map(cards().map(n=>[n,n.getBoundingClientRect()]));const order=cards(),from=order.indexOf(card),to=order.indexOf(target);target[from<to?'after':'before'](card);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(const n of cards()){if(n===card)continue;n.getAnimations().forEach(a=>a.cancel());const old=before.get(n),now=n.getBoundingClientRect();n.animate([{transform:'translate('+(old.left-now.left)+'px,'+(old.top-now.top)+'px)'},{transform:'translate(0,0)'}],{duration:180,easing:'ease-out'});}},end(event,hit){dragging=false;card.classList.remove('note-drag-source');if(hit&&collection.contains(hit)){const ids=cards().filter(n=>n.dataset.pinned===card.dataset.pinned).map(n=>n.dataset.noteId);if(reorderNotes(state.notes,ids))persist();}render();},cancel(){dragging=false;render();}});}
 const activeNote=()=>state.notes.find(n=>n.id===activeNoteId);
 async function act(action){const note=activeNote();if(!note)return;editor.flush();if(action==='delete'&&!await confirmDeleteNote(note))return;const result=action==='delete'?deleteNote(state,note):changeNote(state.notes,note,action,id);if(!result)return;persist();if(action==='duplicate'){section='active';open(result.id);return;}editing=false;activeNoteId=null;render();}
 const editor=bindNoteEditor(host,{getNote:activeNote,persist,getStorageMode,onAction:act});

 function render(){hover.hide();host.hidden=back.hidden=expand.hidden=!editing;collection.hidden=modes.hidden=sections.hidden=editing;newButton.hidden=editing||section!=='active';sectionTabs.setValue(section);setViewSelector(modes,view);if(editing){editor.render();return;}collection.classList.toggle('notes-grid',view==='grid');collection.replaceChildren();for(const note of ordered()){const card=el('button','note-card');card.type='button';card.style.setProperty('--note-accent',/^#[0-9a-f]{6}$/i.test(note.color||'')?note.color:'#506580');const title=el('strong','note-card-title',note.title||'Untitled');if(note.pinned){const icon=el('span','note-card-pin');icon.innerHTML=iconMarkup('pin');icon.setAttribute('aria-label','Pinned');title.prepend(icon);}card.append(title,el('span','note-card-body',note.body||'Empty note'));card.onclick=()=>open(note.id);if(note.tags?.length){const labels=el('span','note-card-tags');for(const tag of note.tags)labels.append(el('span','note-tag',tag));card.append(labels);}hover.bind(card,()=>preview(note));if(section==='active')bindSort(card,note);collection.append(card);}if(!collection.children.length)collection.append(el('p','muted',section==='active'?'Create a note to get started.':'No archived notes.'));}
 function open(noteId,focus=true){editor.flush();activeNoteId=noteId;editing=true;render();if(focus)editor.focus();}
 back.onclick=()=>{editor.flush();editing=false;render();};
 expand.onclick=()=>{const note=activeNote();if(!note)return;editor.flush();openNoteDialog({note,state,id,persist,getStorageMode,onClose:()=>{if(noteCollection(note)!==section||!state.notes.includes(note)){editing=false;activeNoteId=null;}render();}});};
 newButton.onclick=()=>{const note={id:id(),title:'Untitled',body:''};state.notes.push(note);open(note.id,false);persist();editor.focusTitle();};
 root.addEventListener('open-note',event=>{const note=state.notes.find(n=>n.id===event.detail);if(note){section=noteCollection(note);open(event.detail,!root.hidden);}});
 window.addEventListener('pagehide',()=>editor.flush());render();
}
