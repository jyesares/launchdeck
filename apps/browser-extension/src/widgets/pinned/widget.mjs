export default {
 id:"pinned", label:"Pinned", width:3, version:1, legacy:true,
 mount(root){root.innerHTML="<section class=\"link-section\" data-widget=\"pinned\"><div class=\"section-heading inline\"><h2>Pinned</h2><button id=\"add-pin\" class=\"subtle\" type=\"button\">+ Pin a site</button></div><div id=\"pinned\" class=\"shortcut-grid\"></div></section>";return ()=>root.replaceChildren();}
};
