export const palette=['#82b4ff','#b5a2f5','#f18d91','#f5c46b','#79d9a8','#70d4df','#e9a1cf','#aabbd0'];
export const normalizeColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value.toLowerCase():'#aabbd0';
export function resultAppearance(item,actions=[]){
 const types={folder:['Folder','#e5b85c','folder'],pinned:['Pinned','#f5c46b','pin'],bookmark:['Bookmark','#b5a2f5','bookmark'],frequent:['Frequent','#91a6b8','history'],url:['Website','#aabbd0','globe'],external:['App','#79d9a8','app']};
 if(item.kind==='widget')return [item.label||'Widget',normalizeColor(item.color),'bookmark'];
 if(item.kind==='search'||item.kind==='alias')return [item.kind==='alias'?'Alias':'Search',normalizeColor(actions.find(a=>a.id===item.id)?.color),'search'];
 return types[item.kind]||['Result','#aabbd0','globe'];
}
