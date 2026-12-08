export function mountNotes({root,state,el,id,persist,getStorageMode}){
const $=selector=>root.querySelector(selector);
let noteTimer,activeNoteId=state.notes[0]?.id;
function activeNote() { return state.notes.find(n=>n.id===activeNoteId); }
function renderNoteTabs() {
  const root = $('#note-tabs'); root.replaceChildren();
  for (const note of state.notes) {
    const button = el('button','note-tab'+(note.id===activeNoteId?' active':''),note.title || 'Untitled');
    button.type='button'; button.setAttribute('aria-pressed',String(note.id===activeNoteId));
    button.addEventListener('click',()=>{activeNoteId=note.id;renderNotes();});
    root.append(button);
  }
}
function count(){const body=activeNote()?.body||'';$('#note-count').textContent=body.trim()?body.trim().split(/\s+/).length+' words':'';}
function renderNotes() {
  const note=activeNote(); renderNoteTabs();
  $('#note-title').value=note?.title || '';
  $('#note').value=note?.body || '';
  for(const selector of ['#note-title','#note','#delete-note']) $(selector).disabled=!note;
  count();$('#note-status').textContent=note?'Autosave':'';
  $('#note').placeholder=note?'Capture a thought…':'Create a note to get started.';
}
function scheduleNoteSave() {
  $('#note-status').textContent='Saving…'; clearTimeout(noteTimer);
  noteTimer=setTimeout(async()=>{await persist();$('#note-status').textContent=getStorageMode()==='memory'?'Not saved':'Saved';},350);
}
$('#new-note').addEventListener('click',()=>{
  const note={id:id(),title:'Untitled',body:''};state.notes.push(note);activeNoteId=note.id;renderNotes();persist();$('#note-title').focus();$('#note-title').select();
});
$('#delete-note').addEventListener('click',()=>{
  const note=activeNote();if(!note)return;
  if((note.body.trim() || note.title!=='Untitled') && !window.confirm('Delete this note?'))return;
  const index=state.notes.indexOf(note);state.notes.splice(index,1);activeNoteId=state.notes[Math.min(index,state.notes.length-1)]?.id;renderNotes();persist();
});
$('#note-title').addEventListener('input',()=>{const note=activeNote();if(!note)return;note.title=$('#note-title').value;renderNoteTabs();scheduleNoteSave();});
$('#note').addEventListener('input',()=>{const note=activeNote();if(!note)return;note.body=$('#note').value;count();scheduleNoteSave();});
root.addEventListener('open-note',event=>{if(state.notes.some(n=>n.id===event.detail)){activeNoteId=event.detail;renderNotes();$('#note').focus();}});
renderNotes();
}
