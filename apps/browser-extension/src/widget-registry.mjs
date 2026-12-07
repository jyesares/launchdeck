import pinned from './widgets/pinned/widget.mjs';
import frequent from './widgets/frequent/widget.mjs';
import bookmarks from './widgets/bookmarks/widget.mjs';
import notes from './widgets/notes/widget.mjs';
import tasks from './widgets/tasks/widget.mjs';
export const widgets=[pinned,frequent,bookmarks,notes,tasks];
export function mountRegisteredWidgets(grid){
 for(const widget of widgets){const root=document.createElement('div');widget.mount(root);const node=root.firstElementChild;if(!node||root.children.length!==1||node.dataset.widget!==widget.id)throw new Error('Invalid widget root: '+widget.id);grid.append(node);}
}
