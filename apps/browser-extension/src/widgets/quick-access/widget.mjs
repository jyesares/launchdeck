import {createViewSelector} from '../../ui/index.mjs';
export default {
 id:'quick-access',label:'Library',width:3,version:1,legacy:true,styles:true,
 mount(root){root.innerHTML='<section class="panel quick-access library" data-widget="quick-access"><div class="section-heading inline library-heading"><h2>Library</h2><div id="qa-view-slot"></div></div><nav id="qa-tabs" aria-label="Library collections"></nav><div class="library-body"><nav id="qa-tree" aria-label="Bookmark folders" hidden></nav><div class="library-content"><nav id="qa-path" aria-label="Bookmark path"></nav><div id="qa-items" class="shortcut-grid"></div></div></div></section>';const selector=createViewSelector();selector.id='qa-view';root.querySelector('#qa-view-slot').replaceWith(selector);return ()=>root.replaceChildren();}
};
