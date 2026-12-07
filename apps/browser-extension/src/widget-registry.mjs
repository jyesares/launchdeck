import {createWidgetData} from './widget-data.mjs';
import pinned from './widgets/pinned/widget.mjs';
import frequent from './widgets/frequent/widget.mjs';
import bookmarks from './widgets/bookmarks/widget.mjs';
import notes from './widgets/notes/widget.mjs';
import tasks from './widgets/tasks/widget.mjs';
export const widgets=[pinned,frequent,bookmarks,notes,tasks];
export function validateWidgets(definitions){
 const ids=new Set();
 for(const w of definitions){
  if(!w||! /^[a-z][a-z0-9-]{0,39}$/.test(w.id)||ids.has(w.id)||typeof w.label!=='string'||!w.label.trim()||![1,2,3].includes(w.width)||!Number.isInteger(w.version)||w.version<1||typeof w.mount!=='function')throw new Error('Invalid or duplicate widget definition: '+w?.id);
  ids.add(w.id);
 }
 return definitions;
}
validateWidgets(widgets);
export function initializeWidgets(grid,context){
 for(const widget of widgets){
  const root=Array.from(grid.children).find(node=>node.dataset.widget===widget.id);
  if(widget.initialize){const storage=createWidgetData(context.state,widget.id,context.persist);widget.initialize(widget.legacy?{...context,root,storage}:{root,storage});}
 }
}
export function mountRegisteredWidgets(grid){
 for(const widget of widgets){const root=document.createElement('div');widget.mount(root);const node=root.firstElementChild;if(!node||root.children.length!==1||node.dataset.widget!==widget.id)throw new Error('Invalid widget root: '+widget.id);grid.append(node);const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('./widgets/'+widget.id+'/styles.css',import.meta.url).href;if(widget.styles)document.head.append(style);}
}
