import {confirmDeleteNote} from './confirm-delete.mjs';
import {changeNote,deleteNote} from './model.mjs';
import {mountNoteEditor,bindNoteEditor} from './editor.mjs';
export function notesLauncher({state,persist,id,reveal,root,getStorageMode}){
 return {label:'Note',color:'#79d9a8',search(query){
  const raw=query.trim(),q=raw.toLowerCase();if(!q)return [];
  const command=raw.match(/^@?note\s+(.+)$/i);if(command){const title=command[1].trim();if(title)return [{id:'create:'+title,title:'Create note · '+title,detail:'Open a new note',score:180}];}
  return state.notes.filter(n=>!n.archived&&!n.deletedAt&&(n.title+' '+n.body+' '+(n.tags||[]).join(' ')).toLowerCase().includes(q)).map(n=>({id:n.id,title:n.title||'Untitled',detail:n.body.slice(0,120),score:n.title.toLowerCase().includes(q)?125:95}));
 },open(noteId){
  let note;if(noteId.startsWith('create:')){if(navigator.onLine===false)return;const title=noteId.slice(7).trim();if(!title)return;note={id:id(),title,body:''};state.notes.push(note);persist();noteId=note.id;}else note=state.notes.find(n=>n.id===noteId&&!n.archived&&!n.deletedAt);if(!note)return;
  if(reveal()){root.dispatchEvent(new CustomEvent('open-note',{detail:noteId}));return;}
  openNoteDialog({note,state,id,persist,getStorageMode,onClose:()=>{}});
 }};
}
export function openNoteDialog({note,state,id,persist,getStorageMode,onClose=()=>{}}){
  const dialog=document.createElement('dialog');dialog.className='notes-explorer';
  dialog.setAttribute('aria-label','Edit note');
  const heading=document.createElement('h2');heading.textContent='Edit note';
  const host=mountNoteEditor(document.createElement('div'));
  const editor=bindNoteEditor(host,{getNote:()=>note,persist,getStorageMode,onAction:state?async action=>{if(navigator.onLine===false)return;editor.flush();if(action==='delete'&&!await confirmDeleteNote(note))return;if(navigator.onLine===false)return;const result=action==='delete'?deleteNote(state,note):changeNote(state.notes,note,action,id);if(!result)return;persist();if(action==='duplicate'){note=result;editor.render();}else dialog.close();}:undefined});
  const close=document.createElement('button');close.textContent='Close';close.className='subtle';close.type='button';close.onclick=()=>dialog.close();
  const footer=document.createElement('div');footer.className='notes-explorer-footer';footer.append(close);
  const flush=()=>editor.flush();
  window.addEventListener('pagehide',flush);
  dialog.addEventListener('close',()=>{flush();window.removeEventListener('pagehide',flush);dialog.remove();onClose();});
  dialog.append(heading,host,footer);document.body.append(dialog);editor.render();dialog.showModal();editor.focus();
}
