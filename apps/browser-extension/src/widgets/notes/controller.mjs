import {bindNoteEditor} from './editor.mjs';
export function mountNotes({root,state,el,id,persist,getStorageMode}){
 const $=selector=>root.querySelector(selector);
 let activeNoteId=state.notes[0]?.id;
 const activeNote=()=>state.notes.find(n=>n.id===activeNoteId);
 function renderNoteTabs(){const tabs=$('#note-tabs');tabs.replaceChildren();for(const note of state.notes){const button=el('button','note-tab'+(note.id===activeNoteId?' active':''),note.title||'Untitled');button.type='button';button.setAttribute('aria-pressed',String(note.id===activeNoteId));button.onclick=()=>{editor.flush();activeNoteId=note.id;render();};tabs.append(button);}}
 const editor=bindNoteEditor($('.note-editor-host'),{getNote:activeNote,persist,getStorageMode,onTitle:renderNoteTabs,onDelete:()=>{const note=activeNote();if(!note)return;if((note.body.trim()||note.title!=='Untitled')&&!window.confirm('Delete this note?'))return;editor.flush();const index=state.notes.indexOf(note);state.notes.splice(index,1);activeNoteId=state.notes[Math.min(index,state.notes.length-1)]?.id;render();persist();}});
 function render(){renderNoteTabs();editor.render();}
 $('#new-note').onclick=()=>{editor.flush();const note={id:id(),title:'Untitled',body:''};state.notes.push(note);activeNoteId=note.id;render();persist();editor.focusTitle();};
 root.addEventListener('open-note',event=>{if(state.notes.some(n=>n.id===event.detail)){editor.flush();activeNoteId=event.detail;render();if(!root.hidden)editor.focus();}});
 window.addEventListener('pagehide',()=>editor.flush());
 render();
}
