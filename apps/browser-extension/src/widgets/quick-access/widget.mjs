export default {
 id:'quick-access',label:'Quick Access',width:3,version:1,legacy:true,styles:true,
 mount(root){root.innerHTML='<section class="panel quick-access" data-widget="quick-access"><div class="section-heading inline"><h2>Quick Access</h2><button id="qa-view" class="subtle" type="button">List</button><button id="add-pin" class="subtle" type="button">+ Pin a site</button></div><nav id="qa-tabs" aria-label="Quick Access collections"></nav><nav id="qa-path" aria-label="Bookmark path"></nav><div id="qa-items" class="shortcut-grid"></div></section>';return ()=>root.replaceChildren();}
};
