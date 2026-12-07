export default {
 id:"bookmarks", label:"Bookmarks", width:1, version:1, legacy:true,
 mount(root){root.innerHTML="<section class=\"panel\" data-widget=\"bookmarks\"><div class=\"section-heading inline\"><h2>Bookmarks</h2><span id=\"bookmark-count\" class=\"muted\"></span></div><label class=\"sr-only\" for=\"bookmark-filter\">Filter bookmarks</label><input id=\"bookmark-filter\" class=\"small-input\" placeholder=\"Filter bookmarks…\"><div id=\"bookmarks\" class=\"bookmark-list\"></div></section>";return ()=>root.replaceChildren();}
};
