import {mountNotes} from './controller.mjs';
export default {
 id:"notes", label:"Notes", width:1, version:1, legacy:true,
 initialize:mountNotes,
 mount(root){root.innerHTML="<section class=\"panel notes-panel\" data-widget=\"notes\"><div class=\"section-heading inline\"><h2>Notes</h2><button id=\"new-note\" class=\"subtle\" type=\"button\">+ New</button></div><div id=\"note-tabs\" class=\"note-tabs\" aria-label=\"Select note\"></div><div class=\"note-toolbar\"><label class=\"sr-only\" for=\"note-title\">Note title</label><input id=\"note-title\" placeholder=\"Untitled note\"><button id=\"delete-note\" class=\"icon-button\" type=\"button\" aria-label=\"Delete note\" title=\"Delete note\">×</button></div><label class=\"sr-only\" for=\"note\">Note content</label><textarea id=\"note\" placeholder=\"Capture a thought…\"></textarea><span id=\"note-status\" class=\"muted\" aria-live=\"polite\"></span></section>";return ()=>root.replaceChildren();}
};
