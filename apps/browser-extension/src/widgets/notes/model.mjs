export function noteCollection(note){return note.deletedAt?'trash':note.archived?'archive':'active';}
export function changeNote(notes,note,action,id,now=Date.now()){
 if(!notes.includes(note))return null;
 switch(action){
 case 'duplicate':{const copy={...note,id:id(),title:note.title+' (copy)',tags:[...(note.tags||[])],archived:false,deletedAt:null,pinned:false};notes.push(copy);return copy;}
 case 'archive':note.archived=true;break;
 case 'restore':note.archived=false;note.deletedAt=null;break;
 case 'trash':note.deletedAt=now;break;
 case 'purge':if(noteCollection(note)!=='trash')return null;notes.splice(notes.indexOf(note),1);break;
 default:return null;
 }return note;
}
