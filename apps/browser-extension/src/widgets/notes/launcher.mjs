export function notesLauncher({state,persist,id,reveal,root}){
 return {label:'Note',color:'#79d9a8',search(query){
  const q=query.trim().toLowerCase();if(!q)return [];
  return state.notes.filter(n=>!n.archived&&!n.deletedAt&&(n.title+' '+n.body+' '+(n.tags||[]).join(' ')).toLowerCase().includes(q)).map(n=>({id:n.id,title:n.title||'Untitled',detail:n.body.slice(0,120),score:n.title.toLowerCase().includes(q)?125:95}));
 },open(noteId){
  const note=state.notes.find(n=>n.id===noteId);if(!note)return;
  if(reveal()){root.dispatchEvent(new CustomEvent('open-note',{detail:noteId}));return;}
  const dialog=document.createElement('dialog');dialog.className='notes-explorer';
  const title=document.createElement('input');title.value=note.title;title.setAttribute('aria-label','Note title');
  const body=document.createElement('textarea');body.value=note.body;body.setAttribute('aria-label','Note content');
  const close=document.createElement('button');close.textContent='Close';close.onclick=()=>dialog.close();
  const save=()=>{note.title=title.value;note.body=body.value;persist();};
  title.onchange=body.onchange=save;dialog.addEventListener('close',()=>{save();dialog.remove();root.dispatchEvent(new CustomEvent('open-note',{detail:noteId}));});
  dialog.append(title,body,close);document.body.append(dialog);dialog.showModal();body.focus();
 }};
}
