export default {
 id:"frequent", label:"Frequently visited", width:3, version:1, legacy:true,
 mount(root){root.innerHTML="<section class=\"link-section\" data-widget=\"frequent\"><div class=\"section-heading inline\"><h2>Frequently visited</h2><span class=\"muted\">From this browser</span></div><div id=\"top-sites\" class=\"shortcut-grid\"></div></section>";return ()=>root.replaceChildren();}
};
