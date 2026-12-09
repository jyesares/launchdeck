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

export function reorderNotes(notes,ids){const group=notes.filter(n=>ids.includes(n.id));if(group.length!==ids.length||new Set(ids).size!==ids.length||group.some(n=>noteCollection(n)!=='active'||!!n.pinned!==!!group[0].pinned))return false;const byId=new Map(group.map(n=>[n.id,n]));let index=0;for(let i=0;i<notes.length;i++)if(byId.has(notes[i].id))notes[i]=byId.get(ids[index++]);return true;}

export const RETENTION_OPTIONS=[7,15,30,90,null];
export const DEFAULT_RETENTION=30;
export function normalizeRetention(value){return RETENTION_OPTIONS.includes(value)?value:DEFAULT_RETENTION;}
export function remainingTrashDays(note,days=DEFAULT_RETENTION,now=Date.now()){days=normalizeRetention(days);if(days===null||!Number.isFinite(note.deletedAt)||note.deletedAt<=0||note.deletedAt>now)return null;return Math.max(0,Math.ceil((note.deletedAt+days*86400000-now)/86400000));}
export function expiredTrashIds(notes,days=DEFAULT_RETENTION,now=Date.now()){return notes.filter(note=>remainingTrashDays(note,days,now)===0).map(note=>note.id);}

export function purgeNote(state,note,now=Date.now()){if(!state.notes.includes(note)||noteCollection(note)!=='trash')return null;state.noteTombstones=[...(state.noteTombstones||[]).filter(n=>n.id!==note.id),{id:note.id,deletedAt:now}];state.notes.splice(state.notes.indexOf(note),1);return note;}

export function deleteNote(state,note,now=Date.now()){if(!state.notes.includes(note))return null;state.noteTombstones=[...(state.noteTombstones||[]).filter(n=>n.id!==note.id),{id:note.id,deletedAt:now}];state.notes.splice(state.notes.indexOf(note),1);return note;}
