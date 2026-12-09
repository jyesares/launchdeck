import {encode,bytes,normalize} from '../apps/browser-extension/src/storage-v2.mjs';
const id=i=>String(i).padStart(8,'0')+'-1234-4123-8123-123456789abc';
const measure=(name,state)=>{const entries=Object.entries(encode(state));const total=entries.reduce((n,[k,v])=>n+bytes(k,v),0);const markers=entries.filter(([k])=>k.startsWith('launchdeck.v2.note-deleted.'));return {scenario:name,bytes:total,keys:entries.length,markerBytes:markers.reduce((n,[k,v])=>n+bytes(k,v),0)};};
const base=normalize({});
const rows=[measure('baseline',base)];
for(const count of [1,10,100,200,500]){
 const notes=Array.from({length:count},(_,i)=>({id:id(i),title:'',body:'',archived:false,pinned:false,deletedAt:null,tags:[]}));
 rows.push(measure(count+' empty notes',{...base,notes}));
 rows.push(measure(count+' trashed notes',{...base,notes:notes.map(n=>({...n,deletedAt:1700000000000}))}));
 rows.push(measure(count+' purged notes',{...base,noteTombstones:notes.map(n=>({id:n.id,deletedAt:1700000000000}))}));
 if(count<=200)rows.push(measure(count+' tasks',{...base,tasks:notes.map(n=>({id:n.id,title:'Task',done:false}))}));
}
console.table(rows);
