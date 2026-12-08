import {mountNoteEditor} from './editor.mjs';
import {notesLauncher} from './launcher.mjs';
import {mountNotes} from './controller.mjs';
export default {
 id:"notes", label:"Notes", width:1, version:1, legacy:true,
 initialize:mountNotes, launcher:notesLauncher,
 mount(root){root.innerHTML="<section class=\"panel notes-panel\" data-widget=\"notes\"><div class=\"section-heading inline notes-heading\"><h2>Notes</h2><button id=\"new-note\" class=\"subtle\" type=\"button\">+ New note</button></div><div id=\"note-tabs\" class=\"note-tabs\" aria-label=\"Select note\"></div><div class=\"note-editor-host\"></div></section>";mountNoteEditor(root.querySelector('.note-editor-host'));return ()=>root.replaceChildren();}
};
