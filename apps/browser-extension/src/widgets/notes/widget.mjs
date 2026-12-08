import {notesLauncher} from './launcher.mjs';
import {mountNotes} from './controller.mjs';
export default {
 id:"notes", label:"Notes", width:1, version:1, legacy:true,
 initialize:mountNotes, launcher:notesLauncher,
 mount(root){root.innerHTML="<section class=\"panel notes-panel\" data-widget=\"notes\"><div class=\"section-heading inline notes-heading\"><h2>Notes</h2><button id=\"new-note\" class=\"subtle\" type=\"button\">+ New note</button></div><div id=\"note-tabs\" class=\"note-tabs\" aria-label=\"Select note\"></div><div class=\"note-toolbar\"><label class=\"sr-only\" for=\"note-title\">Note title</label><input id=\"note-title\" placeholder=\"Untitled note\"><button id=\"delete-note\" class=\"icon-button\" type=\"button\" aria-label=\"Delete note\" title=\"Delete note\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"><path d=\"M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 10v7 M14 10v7\"/></svg></button></div><label class=\"sr-only\" for=\"note\">Note content</label><textarea id=\"note\" placeholder=\"Capture a thought…\"></textarea><div class=\"note-footer\"><span id=\"note-status\" class=\"muted\" aria-live=\"polite\"></span><span id=\"note-count\" class=\"muted\"></span></div></section>";return ()=>root.replaceChildren();}
};
