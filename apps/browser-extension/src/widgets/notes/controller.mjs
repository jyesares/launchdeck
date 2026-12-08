import {bindNoteEditor} from './editor.mjs';
export function mountNotes({root,state,el,id,persist,getStorageMode}){
 const $=selector=>root.querySelector(selector);
 let activeNoteId=state.notes[0]?.id,view='editor';
 const host=$('.note-editor-host'),tabs=$('#note-tabs');
 const modes=el('div','notes-modes'),collection=el('div','notes-collection');
 tabs.before(modes);host.before(collection);
 for(const mode of ['grid','list','editor']){const button=el('button','subtle',mode[0].toUpperCase()+mode.slice(1));button.type='button';button.dataset.mode=mode;button.onclick=()=>{editor.flush();view=mode;chrome.storage.local.set({'launchdeck.notes.view':view}).catch(console.warn);render();};modes.append(button);}
 chrome.storage.local.get('launchdeck.notes.view').then(data=>{if(['grid','list','editor'].includes(data['launchdeck.notes.view'])){view=data['launchdeck.notes.view'];render();}}).catch(console.warn);
 const ordered=()=>[...state.notes].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned));
 const activeNote=()=>state.notes.find(n=>n.id===activeNoteId);
 function renderNoteTabs(){const tabs=$('#note-tabs');tabs.replaceChildren();for(const note of ordered()){const button=el('button','note-tab'+(note.id===activeNoteId?' active':''),note.title||'Untitled');button.type='button';button.setAttribute('aria-pressed',String(note.id===activeNoteId));button.onclick=()=>{editor.flush();activeNoteId=note.id;render();};tabs.append(button);}}
 const editor=bindNoteEditor($('.note-editor-host'),{getNote:activeNote,persist,getStorageMode,onTitle:renderNoteTabs,onMetadata:renderNoteTabs,onDelete:()=>{const note=activeNote();if(!note)return;if((note.body.trim()||note.title!=='Untitled')&&!window.confirm('Delete this note?'))return;editor.flush();const index=state.notes.indexOf(note);state.notes.splice(index,1);activeNoteId=state.notes[Math.min(index,state.notes.length-1)]?.id;render();persist();}});
 function render(){renderNoteTabs();editor.render();tabs.hidden=host.hidden=view!=='editor';collection.hidden=view==='editor';collection.classList.toggle('notes-grid',view==='grid');for(const button of modes.children)button.setAttribute('aria-pressed',String(button.dataset.mode===view));collection.replaceChildren();if(view==='editor')return;for(const note of ordered()){const card=el('button','note-card');card.type='button';card.style.setProperty('--note-accent',/^#[0-9a-f]{6}$/i.test(note.color||'')?note.color:'#506580');card.append(el('strong','', (note.pinned?'★ ':'')+(note.title||'Untitled')),el('span','note-card-body',note.body||'Empty note'));card.onclick=()=>{activeNoteId=note.id;view='editor';render();editor.focus();};collection.append(card);}if(!collection.children.length)collection.append(el('p','muted','Create a note to get started.'));}
 $('#new-note').onclick=()=>{editor.flush();const note={id:id(),title:'Untitled',body:''};state.notes.push(note);activeNoteId=note.id;view='editor';render();persist();editor.focusTitle();};
 root.addEventListener('open-note',event=>{if(state.notes.some(n=>n.id===event.detail)){editor.flush();activeNoteId=event.detail;view='editor';render();if(!root.hidden)editor.focus();}});
 window.addEventListener('pagehide',()=>editor.flush());
 render();
}
