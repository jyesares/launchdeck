import {nativeRequest,nativeActions} from './native-agent.mjs';
import {mountWidgets} from './widget-editor.mjs';
import { loadState, saveState, storageUsage } from './storage.js';
import {catalogApps,normalizeApps} from './protocol-apps.mjs';
import { resolve, externalUrl, expandExternal, templateExample, customStaticUrl, approvedAppUrl, approvedLaunch } from './launcher.mjs';
import { buildTemplate, candidates } from './action-builder.mjs';

const $ = selector => document.querySelector(selector);
const result = await loadState();
let state = result.state;
let storageMode = result.mode;
let bookmarkSites = [];
let bookmarkTree = [];
let topSites = [];
let noteTimer;
let activeNoteId = state.notes[0]?.id;
let saveQueue = Promise.resolve();
const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const safeUrl = candidate => { try { const u = new URL(candidate); return ['http:', 'https:'].includes(u.protocol) ? u.href : null; } catch { return null; } };
const displayHost = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };
const favicon = url => { try { return new URL(url).origin + '/favicon.ico'; } catch { return ''; } };
const el = (tag, cls, value) => { const n = document.createElement(tag); if (cls) n.className = cls; if (value !== undefined) n.textContent = value; return n; };
const status = async mode => {
  const node=$('#storage-status');
  const label=mode==='sync'?'Chrome Sync':mode==='local'?'Saved locally':'Not saved';
  node.textContent=label;
  const usage=await storageUsage();
  if(usage.sync!==null)node.textContent=label+' · '+(usage.sync/1024).toFixed(1)+' / '+(usage.limit/1024).toFixed(0)+' KiB';
  node.title=usage.local===null?'Storage usage unavailable':'Local storage: '+usage.local+' bytes. Sync usage includes all extension keys.';
};
status(storageMode);
function persist() {
  const snapshot = structuredClone(state);
  saveQueue = saveQueue.catch(() => {}).then(async () => { storageMode = await saveState(snapshot); status(storageMode); });
  return saveQueue;
}
function isPinned(url) {
  return state.pinned.some(p => safeUrl(p.url) === safeUrl(url));
}
function addPin(site) {
  const url = safeUrl(site.url);
  if (!url) return 'Use a valid HTTP(S) URL.';
  if (isPinned(url)) return 'This site is already pinned.';
  if (state.pinned.length >= 60) return 'Maximum of 60 pinned sites reached.';
  state.pinned.push({id:id(), title:site.title?.trim() || displayHost(url), url});
  refreshPins();
}
function refreshPins() {
  renderPinned(); renderTopSites(); renderBookmarks($('#bookmark-filter').value); persist();
}
function pinButton(site) {
  const pinned = isPinned(site.url);
  const button = el('button', 'pin-toggle' + (pinned ? ' is-pinned' : ''));
  button.type = 'button';
  button.title = (pinned ? 'Unpin ' : 'Pin ') + (site.title || displayHost(site.url));
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-pressed', String(pinned));
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const path = document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d','M16 3l5 5-4 2-3 5v3l-2 2-4-4-5 5 5-5-4-4 2-2h3l5-3z');
  svg.append(path); button.append(svg);
  button.addEventListener('click', () => {
    if (isPinned(site.url)) {
      state.pinned = state.pinned.filter(p => safeUrl(p.url) !== safeUrl(site.url));
      refreshPins();
    } else {
      const error = addPin(site);
      if (error) window.alert(error);
    }
  });
  return button;
}
function shortcut(site) {
  const wrapper = el('div', 'shortcut');
  const a = el('a', 'shortcut-link'); a.href = site.url; a.title = site.title || site.url; a.rel = 'noopener noreferrer';
  const image = el('img', 'favicon'); image.src = favicon(site.url); image.alt = ''; image.loading = 'lazy';
  a.append(image, el('span', 'shortcut-title', site.title || displayHost(site.url))); wrapper.append(a);
  wrapper.append(pinButton(site));
  return wrapper;
}
function renderPinned() {
  const root = $('#pinned'); root.replaceChildren();
  if (!state.pinned.length) root.append(el('p', 'empty', 'No pinned sites yet. Add the pages you use most.'));
  for (const site of state.pinned) if (safeUrl(site.url)) root.append(shortcut(site));
}
function renderTopSites() {
  const root = $('#top-sites'); root.replaceChildren();
  if (!topSites.length) root.append(el('p', 'empty', 'Chrome did not return any frequently visited sites.'));
  for (const site of topSites.slice(0, 12)) if (safeUrl(site.url)) root.append(shortcut(site));
}
function flatten(nodes, acc = []) {
  for (const node of nodes) {
    if (node.url && safeUrl(node.url)) acc.push({title:node.title, url:node.url});
    if (node.children) flatten(node.children, acc);
  }
  return acc;
}
function renderBookmarks(filter = '') {
  const root = $('#bookmarks'); root.replaceChildren();
  const matches = bookmarkSites.filter(x => (x.title + ' ' + x.url).toLowerCase().includes(filter.toLowerCase())).slice(0, 30);
  $('#bookmark-count').textContent = bookmarkSites.length + ' links';
  if (!matches.length) root.append(el('p', 'empty', bookmarkSites.length ? 'No matching bookmarks.' : 'No bookmarks found or permission unavailable.'));
  for (const site of matches) {
    const link = el('a', 'bookmark'); link.href = site.url; link.rel = 'noopener noreferrer';
    const img = el('img', 'small-favicon'); img.alt = ''; img.src = favicon(site.url);
    const labels = el('div', 'bookmark-labels');
    labels.append(el('span', '', site.title || displayHost(site.url)), el('small', '', displayHost(site.url)));
    link.append(img, labels);
    const row = el('div', 'bookmark-row'); row.append(link, pinButton(site)); root.append(row);
  }
}
function renderTasks() {
  const root = $('#tasks'); root.replaceChildren();
  $('#task-count').textContent = state.tasks.filter(x => !x.done).length + ' remaining';
  if (!state.tasks.length) root.append(el('p', 'empty', 'No tasks. Enjoy your clear list!'));
  for (const task of state.tasks) {
    const row = el('div', 'task' + (task.done ? ' completed' : ''));
    const checkbox = el('button','task-check',task.done ? '✓' : '');
    checkbox.type = 'button'; checkbox.setAttribute('role','checkbox'); checkbox.setAttribute('aria-checked',String(Boolean(task.done))); checkbox.setAttribute('aria-label','Complete '+task.title);
    checkbox.addEventListener('click', () => { task.done = !task.done; checkbox.textContent = task.done ? '✓' : ''; checkbox.setAttribute('aria-checked',String(task.done)); row.classList.toggle('completed',task.done); $('#task-count').textContent = state.tasks.filter(x => !x.done).length + ' remaining'; persist(); });
    const label = el('span', 'task-title', task.title);
    const remove = el('button', 'task-remove', '×'); remove.type = 'button'; remove.setAttribute('aria-label','Delete '+task.title);
    remove.addEventListener('click', () => { state.tasks = state.tasks.filter(t => t.id !== task.id); renderTasks(); persist(); });
    row.append(checkbox,label,remove); root.append(row);
  }
}
let suggestions=[], selectedSuggestion=0;
let native=[];
const appStorage=await chrome.storage.local.get(['protocolApps','removedProtocolApps']);
let removedProtocolApps=Array.isArray(appStorage.removedProtocolApps)?appStorage.removedProtocolApps:[];
let protocolApps=catalogApps(appStorage.protocolApps,removedProtocolApps);
let usage={};
try { usage=(await chrome.storage.local.get('launcherUsage')).launcherUsage||{}; } catch {}
function closeSuggestions(){
  $('#suggestions').hidden=true; $('#search-input').setAttribute('aria-expanded','false'); $('#search-input').removeAttribute('aria-activedescendant');
}
function updateSelection(){
  const rows=$('#suggestions').children;
  Array.from(rows).forEach((row,i)=>{row.classList.toggle('selected',i===selectedSuggestion);row.setAttribute('aria-selected',String(i===selectedSuggestion));});
  if(rows[selectedSuggestion]){$('#search-input').setAttribute('aria-activedescendant',rows[selectedSuggestion].id);rows[selectedSuggestion].scrollIntoView({block:'nearest'});}
}
function launch(item,newTab=false){
  if(!item)return;
  if(item.fill){$('#search-input').value=item.fill;$('#search-input').focus();updateHint();return;}
  if(item.kind==='native'){closeSuggestions();nativeRequest('launch',item.id).then(()=>{$('#search-hint').textContent='Opened '+item.title;}).catch(e=>{$('#search-hint').textContent='Native agent: '+e.message;});return;}
  if(item.kind==='external'){
    const url=protocolApps.some(a=>a.id===item.id&&approvedLaunch(a,item.url))?item.url:null;if(!url)return;
    if(!window.confirm('Open an external application?\n'+url))return;
    closeSuggestions();window.location.assign(url);return;
  }
  if(!item.url)return;
  usage[item.id]=(usage[item.id]||0)+1;
  // Record action frequency only; never persist typed queries or visited URLs here.
  if(item.kind==='search')chrome.storage.local.set({launcherUsage:Object.fromEntries(state.actions.map(a=>[a.id,usage[a.id]||0]))}).catch(console.warn);
  closeSuggestions();
  if(newTab||(item.kind==='search'&&state.actions.some(a=>a.id===item.id&&a.openInNewTab===true)))window.open(item.url,'_blank','noopener,noreferrer');else window.location.assign(item.url);
}
function renderActions() {
  const root = $('#engines'); root.replaceChildren();
  for (const action of state.actions) {
    const button = el('button','engine'+(state.preferredAction === action.id ? ' active' : ''),action.name);
    button.type = 'button'; button.title = action.name + ' (' + action.alias + ')';
    button.addEventListener('click', () => { state.preferredAction = action.id; renderActions(); updateHint(); persist(); $('#search-input').focus(); });
    root.append(button);
  }
}
function updateHint(){
  const input=$('#search-input'), root=$('#suggestions');
  suggestions=resolve(input.value,{actions:state.actions,preferredAction:state.preferredAction,pinned:state.pinned,bookmarks:bookmarkSites,topSites,usage,native,protocolApps});
  selectedSuggestion=0;root.replaceChildren();
  $('#search-hint').textContent='↑ ↓ Select · Tab Complete · Enter Open · Ctrl+Enter New tab · Esc Close';
  if(!suggestions.length||document.activeElement!==input){closeSuggestions();return;}
  for(const [i,item] of suggestions.entries()){
    const row=el('div','suggestion');row.id='suggestion-'+i;row.setAttribute('role','option');
    row.append(el('span','suggestion-kind',item.kind),el('span','suggestion-title',item.title),el('span','suggestion-detail',item.detail));
    row.addEventListener('pointerdown',e=>e.preventDefault());
    row.addEventListener('click',()=>launch(item));root.append(row);
  }
  root.hidden=false;input.setAttribute('aria-expanded','true');updateSelection();
}
function validateAction(data, existingId) {
  if (!data.name.trim() || !/^[a-z0-9_-]{1,24}$/i.test(data.alias)) return 'Provide a name and a valid short alias.';
  if (state.actions.some(a => a.alias.toLowerCase() === data.alias.toLowerCase() && a.id !== existingId)) return 'Alias already in use.';
  if (!data.template.includes('%s') || !safeUrl(data.template.replaceAll('%s', 'example'))) return 'Use an HTTP(S) URL containing %s.';
  return null;
}
function showModal(title, inputFields, save) {
  $('#modal-title').textContent = title; $('#modal-error').textContent = '';
  const root = $('#modal-fields'); root.replaceChildren();
  for (const field of inputFields) {
    const label = el('label','field'); label.append(el('span','',field.label));
    if(field.options){
      const group=el('fieldset','pattern-group');
      group.append(el('legend','',field.label));
      for(const [value,title,description] of field.options){
        const choice=el('label','pattern-choice');
        const radio=el('input');radio.type='radio';radio.name=field.key;radio.value=value;radio.checked=value===(field.value||'');
        const copy=el('span','pattern-copy');copy.append(el('strong','',title),el('small','',description));
        choice.append(radio,copy);group.append(choice);
      }
      if(field.help)group.append(el('small','pattern-help',field.help));
      root.append(group);continue;
    }
    const input=el('input');input.name=field.key;input.value=field.value||'';input.placeholder=field.placeholder||'';input.required=!field.optional;
    label.append(input); root.append(label);
  }
  $('#modal-form').onsubmit = event => {
    event.preventDefault();
    const message = save(Object.fromEntries(new FormData($('#modal-form'))));
    if (message) { $('#modal-error').textContent = message; return; }
    $('#modal').close();
  };
  $('#modal').showModal(); root.querySelector('input')?.focus();
}
function editAction(existing = null, defaults = {}) {
  showModal(existing ? 'Edit '+existing.name : 'Add search action', [
    {key:'name',label:'Name',value:existing?.name ?? defaults.name,placeholder:'Azure DevOps'},
    {key:'alias',label:'Alias',value:existing?.alias ?? defaults.alias,placeholder:'ado'},
    {key:'template',label:'URL template (%s)',value:existing?.template ?? defaults.template,placeholder:'https://example.com/search?q=%s'},
    {key:'destination',label:'Open results',value:existing?.openInNewTab?'new':'current',options:[['current','Current tab','Replace this dashboard'],['new','New tab','Keep the dashboard open']]},
    {key:'pattern',label:'Automatic suggestions',value:existing?.pattern ?? defaults.pattern,optional:true,options:[['','Alias only','Any text · e.g. emp Juan García'],['number','Numbers','Suggest for 12345'],['ticket','Ticket IDs','Suggest for ABC-123']],help:'The alias always accepts any text.'}
  ], data => {
    const error = validateAction(data, existing?.id); if (error) return error;
    if(!['','number','ticket'].includes(data.pattern.trim()))return 'Use number, ticket or leave empty.';
    const updated = {id:existing?.id || id(),name:data.name.trim(),alias:data.alias.trim(),template:data.template.trim(),pattern:data.pattern.trim(),openInNewTab:data.destination==='new'};
    state.actions = existing ? state.actions.map(a => a.id === existing.id ? updated : a) : [...state.actions,updated];
    renderActions(); updateHint(); persist();
  });
}
function createActionFromUrl(initial=''){
  const dialog=$('#modal'),root=$('#modal-fields'),error=$('#modal-error');
  $('#modal-title').textContent='Create action from URL';error.textContent='';root.replaceChildren();
  const label=el('label','field');label.append(el('span','','Example URL'));
  const input=el('input');input.type='text';input.value=initial;input.placeholder='https://example.com/items/12345';input.required=true;label.append(input);
  const help=el('p','muted','Choose a suggested variable or highlight the exact value in the URL.');
  const options=el('div','builder-options'),preview=el('pre','builder-preview','Select a variable to preview the template.');
  preview.setAttribute('aria-live','polite');
  const select=el('button','subtle','Use highlighted text');select.type='button';
  let chosen=null;
  function choose(start,end){
    try{chosen=buildTemplate(input.value,start,end);preview.textContent=chosen.template;error.textContent='';}
    catch(e){chosen=null;preview.textContent='Select a valid variable.';error.textContent=e.message;}
  }
  function refresh(){
    chosen=null;error.textContent='';preview.textContent='Select a variable to preview the template.';options.replaceChildren();
    for(const item of candidates(input.value)){
      const button=el('button','subtle',item.value);button.type='button';button.title=item.template;
      button.addEventListener('click',()=>{input.focus();input.setSelectionRange(item.start,item.end);choose(item.start,item.end);});options.append(button);
    }
  }
  input.addEventListener('input',refresh);
  select.addEventListener('click',()=>choose(input.selectionStart,input.selectionEnd));
  root.append(label,help,options,select,preview);
  $('#modal-form').onsubmit=event=>{
    event.preventDefault();if(!chosen){error.textContent='Choose a variable first.';return;}
    const host=new URL(input.value).hostname.replace(/^www\./,'');
    dialog.close();editAction(null,{name:host,alias:host.split('.')[0].replace(/[^a-z0-9_-]/gi,'').slice(0,24),template:chosen.template,pattern:chosen.pattern});
  };
  refresh();dialog.showModal();input.focus();
}
function manageActions() {
  const dialog = $('#modal'); const root = $('#modal-fields'); root.replaceChildren();
  $('#modal-title').textContent = 'Manage search actions'; $('#modal-error').textContent = '';
  const list = el('div','actions-list');
  for (const action of state.actions) {
    const row = el('div','action-manage-row'); const details = el('div');
    details.append(el('strong','',action.name+' · '+action.alias+(action.openInNewTab?' · New tab':'')),el('small','',action.template));
    const edit = el('button','subtle','Edit'); edit.type='button'; edit.addEventListener('click',()=>{dialog.close();editAction(action);});
    const remove = el('button','subtle danger','Delete'); remove.type='button'; remove.disabled=state.actions.length===1;
    remove.addEventListener('click',()=>{state.actions=state.actions.filter(a=>a.id!==action.id);if(state.preferredAction===action.id)state.preferredAction=state.actions[0].id;renderActions();updateHint();persist();dialog.close();manageActions();});
    row.append(details,edit,remove); list.append(row);
  }
  const add=el('button','primary','+ Add search action'); add.type='button'; add.addEventListener('click',()=>{dialog.close();editAction();});
  const smart=el('button','primary','+ Create from URL');smart.type='button';smart.addEventListener('click',()=>{dialog.close();createActionFromUrl();});
  const controls=el('div','builder-options');controls.append(smart,add);root.append(list,controls); $('#modal-form').onsubmit=event=>event.preventDefault(); dialog.showModal();
}
$('#modal-cancel').addEventListener('click',()=>$('#modal').close());
$('#manage-engines').addEventListener('click',manageActions);
$('#add-pin').addEventListener('click',()=>showModal('Pin a site',[
  {key:'title',label:'Name',placeholder:'My dashboard'},
  {key:'url',label:'URL',placeholder:'https://example.com'}
],data=>addPin(data)));
$('#search-input').addEventListener('input',updateHint);
$('#search-input').addEventListener('focus',updateHint);
$('#search-input').addEventListener('blur',closeSuggestions);
$('#search-input').addEventListener('keydown',event=>{
  if(event.key==='Escape'){closeSuggestions();return;}
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    if(!suggestions.length)return;
    event.preventDefault();if($('#suggestions').hidden){updateHint();return;}
    selectedSuggestion=(selectedSuggestion+(event.key==='ArrowDown'?1:-1)+suggestions.length)%suggestions.length;updateSelection();
  }
  if(event.key==='Tab'&&!event.shiftKey&&!$('#suggestions').hidden){
    const item=suggestions[selectedSuggestion], input=$('#search-input');
    const completion=item?.fill || (['pinned','bookmark','frequent','url'].includes(item?.kind)?item.url:null);
    if(completion && completion!==input.value){
      event.preventDefault();input.value=completion;updateHint();
    }
  }
  if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();launch(suggestions[selectedSuggestion],true);}
});
$('#search-form').addEventListener('submit',event=>{event.preventDefault();launch(suggestions[selectedSuggestion]);});
$('#task-form').addEventListener('submit',event=>{
  event.preventDefault();const input=$('#task-input');const title=input.value.trim();if(!title)return;
  state.tasks.unshift({id:id(),title,done:false});input.value='';renderTasks();persist();
});
function activeNote() { return state.notes.find(n=>n.id===activeNoteId); }
function renderNoteTabs() {
  const root = $('#note-tabs'); root.replaceChildren();
  for (const note of state.notes) {
    const button = el('button','note-tab'+(note.id===activeNoteId?' active':''),note.title || 'Untitled');
    button.type='button'; button.setAttribute('aria-pressed',String(note.id===activeNoteId));
    button.addEventListener('click',()=>{activeNoteId=note.id;renderNotes();});
    root.append(button);
  }
}
function renderNotes() {
  const note=activeNote(); renderNoteTabs();
  $('#note-title').value=note?.title || '';
  $('#note').value=note?.body || '';
  for(const selector of ['#note-title','#note','#delete-note']) $(selector).disabled=!note;
  $('#note').placeholder=note?'Capture a thought…':'Create a note to get started.';
}
function scheduleNoteSave() {
  $('#note-status').textContent='Saving…'; clearTimeout(noteTimer);
  noteTimer=setTimeout(async()=>{await persist();$('#note-status').textContent=storageMode==='memory'?'Not saved':'Saved';},350);
}
$('#new-note').addEventListener('click',()=>{
  const note={id:id(),title:'Untitled',body:''};state.notes.push(note);activeNoteId=note.id;renderNotes();persist();$('#note-title').focus();$('#note-title').select();
});
$('#delete-note').addEventListener('click',()=>{
  const note=activeNote();if(!note)return;
  if((note.body.trim() || note.title!=='Untitled') && !window.confirm('Delete this note?'))return;
  const index=state.notes.indexOf(note);state.notes.splice(index,1);activeNoteId=state.notes[Math.min(index,state.notes.length-1)]?.id;renderNotes();persist();
});
$('#note-title').addEventListener('input',()=>{const note=activeNote();if(!note)return;note.title=$('#note-title').value;renderNoteTabs();scheduleNoteSave();});
$('#note').addEventListener('input',()=>{const note=activeNote();if(!note)return;note.body=$('#note').value;scheduleNoteSave();});
renderNotes();
$('#bookmark-filter').addEventListener('input',event=>renderBookmarks(event.target.value));
function clock(){ $('#clock').textContent=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit'}).format(new Date()); }
clock();setInterval(clock,30000);
mountWidgets({getLayout:()=>state.layout,saveLayout:layout=>{state.layout=layout;return persist();}});
renderPinned();renderTasks();renderActions();updateHint();
try{topSites=await chrome.topSites.get();}catch(e){console.warn('Top sites unavailable',e);}renderTopSites();
async function refreshBookmarks(){try{bookmarkTree=await chrome.bookmarks.getTree();bookmarkSites=flatten(bookmarkTree);}catch(e){console.warn('Bookmarks unavailable',e);}renderBookmarks($('#bookmark-filter').value);}
await refreshBookmarks();
chrome.bookmarks?.onCreated?.addListener(refreshBookmarks);
chrome.bookmarks?.onRemoved?.addListener(refreshBookmarks);
chrome.bookmarks?.onChanged?.addListener(refreshBookmarks);
chrome.bookmarks?.onMoved?.addListener(refreshBookmarks);
chrome.bookmarks?.onChildrenReordered?.addListener(refreshBookmarks);
const explore=el('button','subtle','Explore folders');explore.type='button';$('#bookmark-count').before(explore);
explore.onclick=()=>{
 const dialog=el('dialog','native-manager'),search=el('input','native-search'),crumb=el('div','builder-options'),list=el('div','bookmark-list'),controls=el('div','builder-options');
 search.placeholder='Search all bookmarks…';search.setAttribute('aria-label','Search all bookmarks');
 let path=[],grid=false;
 const button=(title,fn)=>{const b=el('button','subtle',title);b.type='button';b.onclick=fn;return b;};
 const roots=()=>bookmarkTree.flatMap(n=>n.children||[]);
 function render(){
  crumb.replaceChildren(button('Bookmarks',()=>{path=[];search.value='';render();}));
  path.forEach((folder,i)=>crumb.append(button(folder.title||'Folder',()=>{path=path.slice(0,i+1);search.value='';render();})));
  const q=search.value.trim().toLowerCase();
  const nodes=q?bookmarkSites.filter(n=>(n.title+' '+n.url).toLowerCase().includes(q)):path.at(-1)?.children||roots();
  list.replaceChildren();list.style.cssText=grid?'display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;overflow:auto;min-height:0':'overflow:auto;min-height:0';
  for(const n of nodes){
   if(!n.url){list.append(button('📁 '+(n.title||'Folder'),()=>{path.push(n);search.value='';render();}));continue;}
   if(!safeUrl(n.url))continue;
   const a=el('a','bookmark',n.title||displayHost(n.url));a.href=n.url;a.rel='noopener noreferrer';a.title=n.url;
   const row=el('div','bookmark-row');row.append(a,pinButton(n));list.append(row);
  }
  if(!list.children.length)list.append(el('p','empty','No bookmarks found.'));
 }
 controls.append(button('List / Grid',()=>{grid=!grid;render();}),button('Close',()=>dialog.close()));
 search.oninput=render;dialog.append(el('h2','','Bookmark explorer'),search,crumb,list,controls);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);render();dialog.showModal();
};

const nativeButton=el('button','subtle','Apps');nativeButton.type='button';const manageActionsButton=$('#manage-engines');const managementGroup=document.createElement('div');managementGroup.style.display='flex';managementGroup.style.alignItems='center';managementGroup.style.gap='8px';managementGroup.style.marginLeft='auto';managementGroup.style.flexWrap='wrap';manageActionsButton.before(managementGroup);managementGroup.append(nativeButton,manageActionsButton);
let nativeConnected=false;
async function refreshNative(){try{
 nativeConnected=await chrome.permissions.contains({permissions:['nativeMessaging']});
 native=await nativeActions();nativeButton.textContent=nativeConnected?'Apps ('+(native.length+protocolApps.filter(a=>a.enabled).length)+')':'Apps';updateHint();
}catch(e){nativeConnected=false;native=[];nativeButton.textContent='Apps';updateHint();}}
async function manageNative(){
 const response=await nativeRequest('catalog');
 const dialog=document.createElement('dialog');dialog.className='native-manager';
 const heading=el('h2','','Applications'), subtitle=el('p','native-muted','Choose what appears in your launcher.');
 const search=el('input','native-search'), list=el('div','native-list'), status=el('p','native-muted',''), close=el('button','subtle','Close');
 const filters=el('div','native-filters'), all=el('button','subtle','All'), enabled=el('button','subtle','Enabled'), auxiliary=el('button','subtle','Show auxiliary'), count=el('span','native-muted','');
 let candidates=response.candidates, onlyEnabled=false, showAux=false, busy=false;
 search.placeholder='Search installed applications…';search.setAttribute('aria-label','Search applications');
 function render(){
 count.textContent=candidates.filter(a=>a.enabled).length+' enabled';
 all.setAttribute('aria-pressed',String(!onlyEnabled));enabled.setAttribute('aria-pressed',String(onlyEnabled));auxiliary.setAttribute('aria-pressed',String(showAux));
 list.replaceChildren();
 for(const a of candidates.filter(a=>(showAux||!a.auxiliary||a.enabled)&&(!onlyEnabled||a.enabled)&&(a.title+' '+(a.alias||'')).toLowerCase().includes(search.value.toLowerCase()))){
 const item=el('div','native-item'+(a.enabled?' native-enabled':'')), row=el('div','native-row'), icon=el('span','native-app-icon','▣'), label=el('div','native-name',a.title);
 icon.setAttribute('aria-hidden','true');label.title=a.path||a.title;
 if(a.enabled&&a.alias)label.append(el('small','native-muted','Alias: '+a.alias));
 const toggle=el('button','native-switch');toggle.type='button';toggle.setAttribute('role','switch');toggle.setAttribute('aria-checked',String(a.enabled));toggle.setAttribute('aria-label','Enable '+a.title);toggle.append(el('span',''));
 const settings=el('button','subtle native-settings','⚙');settings.setAttribute('aria-label','Configure '+a.title);settings.hidden=!a.enabled;
 const editor=el('div','native-editor');editor.hidden=true;
 const alias=el('input','');alias.value=a.alias||'';alias.placeholder='Optional custom alias';alias.maxLength=32;alias.setAttribute('aria-label','Alias for '+a.title);
 const save=el('button','subtle','Done');editor.append(alias,save);
 async function change(on,value){if(busy)return;busy=true;toggle.disabled=true;save.disabled=true;try{
 if(on&&!a.enabled&&!window.confirm('Allow LaunchDeck to open '+a.title+'? '+(a.path||'')))return;
 await nativeRequest(on?'enable':'disable',a.id,on?value:undefined);
 candidates=(await nativeRequest('catalog')).candidates;await refreshNative();render();status.textContent='Saved on this device';
 }catch(e){status.textContent=e.message;}finally{busy=false;toggle.disabled=false;save.disabled=false;}}
 toggle.addEventListener('click',()=>change(!a.enabled,a.alias||''));settings.addEventListener('click',()=>{editor.hidden=!editor.hidden;if(!editor.hidden)alias.focus();});save.addEventListener('click',()=>change(true,alias.value.trim()));
 row.append(icon,label,settings,toggle);item.append(row,editor);list.append(item);
 }
 if(!list.children.length)list.append(el('p','native-muted','No applications found. Add your own application link.'));
 }
 all.addEventListener('click',()=>{onlyEnabled=false;render();});enabled.addEventListener('click',()=>{onlyEnabled=true;render();});auxiliary.addEventListener('click',()=>{showAux=!showAux;render();});
 filters.append(all,enabled,auxiliary,count);search.addEventListener('input',render);close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>dialog.remove());
 const footer=el('div','native-footer'), disconnect=el('button','subtle','Disconnect');disconnect.addEventListener('click',async()=>{try{await chrome.permissions.remove({permissions:['nativeMessaging']});await refreshNative();if(!nativeConnected)dialog.close();else status.textContent='Could not disconnect';}catch(e){status.textContent=e.message;}});footer.append(el('span','native-muted','Permissions are stored on this device.'),disconnect,close);
 dialog.append(heading,subtitle,search,filters,list,status,footer);document.body.append(dialog);render();dialog.showModal();
}
async function nativeSetup(){
 const dialog=document.createElement('dialog');dialog.className='native-manager';
 const title=el('h2','','Apps'), description=el('p','','Launch your Windows applications directly from LaunchDeck.');
 const status=el('p','native-muted',''), connect=el('button','subtle','Connect'), close=el('button','subtle','Not now'), disconnect=el('button','subtle','Remove permission');
 const docs=el('a','native-download','View Windows agent releases');docs.href='https://github.com/jyesares/launchdeck/releases';docs.target='_blank';docs.rel='noopener noreferrer';
 disconnect.hidden=!await chrome.permissions.contains({permissions:['nativeMessaging']});
 connect.addEventListener('click',async()=>{try{if(!await chrome.permissions.request({permissions:['nativeMessaging']})){status.textContent='Permission not granted. You can continue without native apps.';return;}await refreshNative();if(nativeConnected){dialog.close();await manageNative();}else{disconnect.hidden=false;status.textContent='Agent unavailable. Install the optional agent and try again.';}}catch(e){status.textContent=e.message;}});
 disconnect.addEventListener('click',async()=>{try{await chrome.permissions.remove({permissions:['nativeMessaging']});await refreshNative();disconnect.hidden=!await chrome.permissions.contains({permissions:['nativeMessaging']});status.textContent=disconnect.hidden?'Permission removed.':'Permission remains active.';}catch(e){status.textContent=e.message;}});
 const footer=el('div','native-footer');footer.append(disconnect,connect,close);close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>dialog.remove());const downloadCard=el('div','native-download-card'), intro=el('div','native-row'), icon=el('span','native-download-icon','↓'), details=el('div','native-name','LaunchDeck Native Agent');details.append(el('small','native-muted','Windows · Optional component'),el('small','native-muted','Per-user installation planned'));intro.append(icon,details);downloadCard.append(intro,docs,el('p','native-muted','Installer not yet published.'));connect.classList.add('native-primary');footer.replaceChildren(disconnect,close,connect);dialog.append(title,description,downloadCard,el('p','native-muted','Already installed? Connect to enable native applications. LaunchDeck works without this integration.'),status,footer);document.body.append(dialog);dialog.showModal();
}
async function manageApps(){
 const dialog=document.createElement('dialog');dialog.className='native-manager';
 const search=el('input','native-search'),list=el('div','native-list'),status=el('p','native-muted'),footer=el('div','native-footer');
 search.placeholder='Search applications…';search.setAttribute('aria-label','Search applications');
 const filters=el('div','native-filters'),all=el('button','subtle','All'),enabled=el('button','subtle','Enabled');let only=false,busy=false;
 async function save(next,removed=removedProtocolApps){if(busy)return false;busy=true;try{const normalized=normalizeApps(next);await chrome.storage.local.set({protocolApps:normalized,removedProtocolApps:removed});removedProtocolApps=removed;protocolApps=catalogApps(normalized,removed);updateHint();render();status.textContent='Saved on this device';return true;}catch(e){status.textContent=e.message;return false;}finally{busy=false;}}
 function render(){
  list.replaceChildren();all.setAttribute('aria-pressed',String(!only));enabled.setAttribute('aria-pressed',String(only));
  for(const a of protocolApps.filter(a=>(!only||a.enabled)&&(a.title+' '+a.alias).toLowerCase().includes(search.value.toLowerCase()))){
   const item=el('div','native-item'+(a.enabled?' native-enabled':'')),row=el('div','native-row'),label=el('div','native-name',a.title),toggle=el('button','native-switch'),settings=el('button','subtle native-settings','⚙'),test=el('button','subtle','Test');
   label.append(el('small','native-muted','Without agent · '+a.alias));toggle.type='button';toggle.setAttribute('role','switch');toggle.setAttribute('aria-checked',String(a.enabled));toggle.setAttribute('aria-label','Enable '+a.title);toggle.append(el('span',''));
   toggle.onclick=()=>{if(!approvedAppUrl(a)){openEditor(a);return;}save(protocolApps.map(x=>x.id===a.id?{...x,enabled:!x.enabled}:x));};settings.setAttribute('aria-label','Configure '+a.title);test.onclick=()=>{if(!approvedAppUrl(a)){openEditor(a);return;}const query=a.url.includes('%s')?window.prompt('Enter a test parameter',a.url.startsWith('steam:')?'730':'reggae'):'';if(query===null)return;const url=expandExternal(a.url,query)||(a.approvedUri===a.url?customStaticUrl(a.url):null);if(!url){status.textContent='Invalid parameter';return;}if(window.confirm('Open approved external URI?\n'+url))window.location.assign(url);};
   settings.textContent='Edit';settings.onclick=()=>openEditor(a);
   const remove=el('button','subtle','Delete');remove.setAttribute('aria-label','Delete '+a.title);remove.onclick=()=>{if(window.confirm('Delete '+a.title+' from LaunchDeck?'))save(protocolApps.filter(x=>x.id!==a.id),removedProtocolApps);};
   row.append(el('span','native-app-icon','▣'),label,test,settings,remove,toggle);item.append(row);list.append(item);
  }
  if(!list.children.length)list.append(el('p','native-muted','No matching applications.'));
 }
 const add=el('button','subtle','Add custom application');
 add.style.marginTop='12px';add.style.marginBottom='8px';add.style.minHeight='36px';add.style.padding='8px 14px';
 function openEditor(existing){
  if(busy)return;
  const editor=document.createElement('dialog');editor.className='native-manager';
  const form=el('form');form.style.display='grid';form.style.gap='12px';
  const name=el('input'),alias=el('input'),uri=el('input'),parameter=el('input');
  name.value=existing?.title||'';alias.value=existing?.alias||'';uri.value=existing?.url||'';parameter.value='reggae';
  name.placeholder='Spotify Search';alias.placeholder='spotify';uri.placeholder='spotify:search:%s';parameter.placeholder='reggae';
  name.maxLength=100;alias.maxLength=32;uri.maxLength=512;parameter.maxLength=200;for(const input of [name,alias,uri,parameter]){input.style.minHeight='38px';input.style.padding='8px 12px';input.style.boxSizing='border-box';input.style.width='100%';}
  function field(title,input,help){const label=el('label');label.style.display='grid';label.style.gap='5px';label.append(el('strong','',title),input);if(help)label.append(el('small','native-muted',help));return label;}
  const paramField=field('Example parameter',parameter,'Used only for the preview and test.');
  const preview=el('div','native-item'),command=el('div'),generated=el('div','native-muted'),error=el('p','native-muted');
  const approval=el('button','native-switch');approval.type='button';approval.setAttribute('role','switch');approval.setAttribute('aria-label','Trust this exact URI');approval.append(el('span'));approval.checked=existing?.approvedUri===uri.value.trim();
  const approvalLabel=el('div','native-item');approvalLabel.style.padding='14px';approvalLabel.style.border='1px solid #80613a';approvalLabel.style.background='rgba(180,130,55,.07)';
  const securityRow=el('div','native-row'),shield=el('span','native-app-icon'),securityText=el('div','native-name','Protocol authorization');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','22');svg.setAttribute('height','22');svg.setAttribute('fill','none');svg.setAttribute('stroke','#e2b66f');svg.setAttribute('stroke-width','1.7');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z M12 8v5 M12 16h.01');svg.append(path);shield.append(svg);
  securityText.append(el('small','native-muted','Authorize this application link before using it.'));
  securityRow.append(shield,securityText,approval);approvalLabel.append(securityRow,el('p','native-muted','Only authorize links you trust. The installed application may perform sensitive operations.'));
  approval.onclick=()=>{approval.checked=!approval.checked;refresh();};let previousUri=uri.value.trim();
  generated.style.overflowWrap='anywhere';preview.append(el('strong','','Preview'),command,generated);
  function refresh(){const template=uri.value.trim();if(template!==previousUri){approval.checked=false;previousUri=template;}const custom=templateExample(template)||customStaticUrl(template);approvalLabel.hidden=!custom;approvalLabel.style.display=custom?'block':'none';approval.setAttribute('aria-checked',String(approval.checked));submit.disabled=!custom||!approval.checked;paramField.hidden=!template.includes('%s');paramField.style.display=paramField.hidden?'none':'grid';command.textContent=alias.value+(paramField.hidden?'':' '+parameter.value);generated.textContent=expandExternal(template,parameter.value)||custom||'Enter a valid URI and example parameter.';}
  for(const input of [name,alias,uri,parameter])input.addEventListener('input',refresh);
  const buttons=el('div','native-footer'),cancel=el('button','subtle','Cancel'),test=el('button','subtle','Test'),submit=el('button','native-primary','Save');
  cancel.type=test.type='button';submit.type='submit';cancel.onclick=()=>editor.close();test.onclick=()=>{const url=approval.checked?(expandExternal(uri.value.trim(),parameter.value)||customStaticUrl(uri.value.trim())):null;if(!url){error.textContent='Invalid URI or parameter';return;}if(window.confirm('Open this exact external URI?\n'+url))window.location.assign(url);};
  form.onsubmit=async event=>{event.preventDefault();const a={id:existing?.id||'custom-'+id(),title:name.value.trim(),alias:alias.value.trim().toLowerCase(),url:uri.value.trim(),enabled:existing?.enabled||false};if(approval.checked&&(templateExample(a.url)||customStaticUrl(a.url))){a.approvedUri=a.url;}else{error.textContent='Authorize the application URI first.';return;}if((!existing&&protocolApps.length>=100)||!normalizeApps([a]).length){error.textContent='Enter a name, valid alias and supported URI.';return;}if(protocolApps.some(x=>x.id!==a.id&&x.alias===a.alias)||state.actions.some(x=>x.alias.toLowerCase()===a.alias)){error.textContent='Alias already in use.';return;}submit.disabled=true;const ok=await save(existing?protocolApps.map(x=>x.id===a.id?a:x):[...protocolApps,a]);submit.disabled=false;if(ok)editor.close();else error.textContent='Could not save application.';};
  buttons.append(cancel,test,submit);form.append(field('Application name',name),field('Launcher alias',alias,'Type this alias in the launcher.'),field('URI or template',uri,'Use %s for a parameter, or enter a fixed URI.'),paramField,preview,approvalLabel,error,buttons);editor.append(el('h2','',existing?'Edit application':'Add application'),form);editor.addEventListener('close',()=>editor.remove());document.body.append(editor);refresh();editor.showModal();
 }
 add.onclick=()=>openEditor(null);
 all.onclick=()=>{only=false;render();};enabled.onclick=()=>{only=true;render();};filters.append(all,enabled);search.oninput=render;
 const agent=el('button','subtle',nativeConnected?'Installed apps (agent)':'Optional native agent'),close=el('button','subtle','Close');agent.onclick=async()=>{dialog.close();try{await refreshNative();if(nativeConnected)await manageNative();else await nativeSetup();}catch{await nativeSetup();}};close.onclick=()=>dialog.close();footer.append(agent,close);
 dialog.append(el('h2','','Apps'),el('p','native-muted','Configure application links. Installation is not automatically detected.'),search,filters,list,add,status,footer);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);render();dialog.showModal();
}
nativeButton.addEventListener('click',manageApps);
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes.protocolApps||changes.removedProtocolApps)){if(changes.removedProtocolApps)removedProtocolApps=changes.removedProtocolApps.newValue||[];protocolApps=catalogApps(changes.protocolApps?changes.protocolApps.newValue:protocolApps,removedProtocolApps);updateHint();}});
chrome.permissions.onRemoved.addListener(refreshNative);
refreshNative();
