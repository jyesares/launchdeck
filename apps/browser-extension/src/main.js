import {createWriteGate} from './write-gate.mjs';
import {sameV3State as samePersistedState} from './storage-compare.mjs';
import {createColorPicker} from './ui/index.mjs';
import {HISTORY_KEY,queryKey,recordChoice,candidateKey} from './launcher-preferences.mjs';
import {normalizeColor,resultAppearance} from './launcher-appearance.mjs';
import {createLinkService} from './link-service.mjs';
import {createLauncherProviders} from './launcher-providers.mjs';
import {createWidgetData} from './widget-data.mjs';
import {widgets,mountRegisteredWidgets,initializeWidgets} from './widget-registry.mjs';
import {normalizeWorkspaces} from './workspaces.mjs';
import {mountWidgets} from './widget-editor.mjs';
import { loadState, saveState, storageUsage, readSyncedState, initialize } from './storage.js';
import {catalogApps,normalizeApps} from './protocol-apps.mjs';
import { parseAliases, resolve, externalUrl, expandExternal, templateExample, customStaticUrl, approvedAppUrl, approvedLaunch } from './launcher.mjs';
import { buildTemplate, candidates } from './action-builder.mjs';

const $ = selector => document.querySelector(selector);
// Request initial launcher focus without stealing it from another page control.
function focusLauncherOnOpen(){
  const input=$('#search-input'),active=document.activeElement;
  if(document.visibilityState==='visible'&&input&&(active===document.body||active===document.documentElement||active===input)){
    input.focus({preventScroll:true});
  }
}
$('#search-input').value='';
focusLauncherOnOpen();

mountRegisteredWidgets($('#widget-grid'));
let result = await loadState();
if(result.mode==='uninitialized'&&navigator.onLine!==false){
  if(window.confirm('Initialize LaunchDeck Storage v3? Existing v2 data will be retained but not imported.')){
    try{await initialize();result=await loadState();}
    catch(error){console.warn('Storage initialization failed',error);window.alert(error.message);}
  }
}
let state = result.state;
let storageMode = result.mode;
const writeGate=createWriteGate({initialized:storageMode==='sync'});
const canWrite=()=>writeGate.canWrite();
let saveQueue = Promise.resolve();
let persistedBaseline = structuredClone(result.baseline??state);
let pendingSaves=0,remoteNoticeTimer,remoteChecking=false,remoteAgain=false;
const sameState=samePersistedState;
function safeToRefresh(){return storageMode==='sync'&&!pendingSaves&&sameState(state,persistedBaseline)&&!document.querySelector('dialog[open],.pointer-sorting,.note-editor-host:not([hidden]) :focus')&&[document.body,document.documentElement,null].includes(document.activeElement);}
function showRemoteNotice(){const node=$('#storage-status');if(document.querySelector('#sync-refresh'))return;const button=document.createElement('button');button.id='sync-refresh';button.className='subtle';button.textContent='Refresh changes';button.onclick=async()=>{await saveQueue;if(storageMode!=='sync'||pendingSaves||!sameState(state,persistedBaseline)){window.alert('Finish saving local changes before refreshing.');return;}location.reload();};node.after(button);}
function scheduleRemoteCheck(){clearTimeout(remoteNoticeTimer);remoteNoticeTimer=setTimeout(checkRemote,450);}
async function checkRemote(){if(remoteChecking){remoteAgain=true;return;}if(pendingSaves){scheduleRemoteCheck();return;}remoteChecking=true;try{const remote=await readSyncedState();if(!remote||sameState(remote,state)){document.querySelector('#sync-refresh')?.remove();return;}if(safeToRefresh()&&document.visibilityState==='hidden'){location.reload();return;}showRemoteNotice();}catch{showRemoteNotice();}finally{remoteChecking=false;if(remoteAgain){remoteAgain=false;scheduleRemoteCheck();}}}
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='sync'&&Object.keys(changes).some(k=>k.startsWith('ld3.')))scheduleRemoteCheck();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&document.querySelector('#sync-refresh'))scheduleRemoteCheck();});
const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const safeUrl = candidate => { try { const u = new URL(candidate); return ['http:', 'https:'].includes(u.protocol) ? u.href : null; } catch { return null; } };
const displayHost = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };
const favicon = url => { try { return new URL(url).origin + '/favicon.ico'; } catch { return ''; } };
const el = (tag, cls, value) => { const n = document.createElement(tag); if (cls) n.className = cls; if (value !== undefined) n.textContent = value; return n; };
const status = async mode => {
  const node=$('#storage-status');
  const label=mode==='sync'?'Chrome Sync':mode==='uninitialized'?'Storage not initialized':'Not saved';
  node.textContent=label;
  const usage=await storageUsage();
  if(usage.sync!==null)node.textContent=label+' · '+(usage.sync/1024).toFixed(1)+' / '+(usage.limit/1024).toFixed(0)+' KiB';
  node.title=usage.local===null?'Storage usage unavailable':'Local storage: '+usage.local+' bytes. Sync usage includes all extension keys.';
};
status(storageMode);
function freezeWrites(reason){
  writeGate.freeze(reason);
  storageMode='memory';
  const node=$('#storage-status');
  node.textContent=reason==='offline'?'Offline · Read only':'Not saved · Read only';
  if(document.querySelector('#storage-reload'))return;
  const button=document.createElement('button');
  button.id='storage-reload';button.className='subtle';button.textContent='Reload storage';
  button.onclick=async()=>{if(navigator.onLine===false)return;await saveQueue;if(window.confirm('Reload saved data? Unsaved changes in this tab will be discarded.'))location.reload();};
  node.after(button);
}
window.addEventListener('offline',()=>freezeWrites('offline'));
if(!writeGate.canWrite())freezeWrites(writeGate.reason);
function persist() {
  const snapshot = structuredClone(state);
  pendingSaves++;
  saveQueue = saveQueue.catch(() => {}).then(async () => {
    try {
      storageMode = await writeGate.write(()=>saveState(snapshot,persistedBaseline));
      if(storageMode==='sync')persistedBaseline=snapshot;
    } catch(error) {
      freezeWrites(writeGate.reason??'failed');
      console.warn('Changes not confirmed by storage',error);
      const node=$('#storage-status');
      node.title=error.message;
      return storageMode;
    }
    if(writeGate.canWrite())status(storageMode);else freezeWrites(writeGate.reason);
    scheduleRemoteCheck();
    return storageMode;
  }).finally(()=>{pendingSaves--;});
  return saveQueue;
}
const links=createLinkService({$,state,el,id,safeUrl,displayHost,favicon,persist,showModal,canWrite});
let launcherProviders;
let suggestions=[], selectedSuggestion=0;
const appStorage=await chrome.storage.local.get(['protocolApps','removedProtocolApps']);
let removedProtocolApps=Array.isArray(appStorage.removedProtocolApps)?appStorage.removedProtocolApps:[];
let protocolApps=catalogApps(appStorage.protocolApps,removedProtocolApps);
let usage={},history=[],historyQueue=Promise.resolve(),activeHash='',hashInput='';
try{const saved=(await chrome.storage.local.get(HISTORY_KEY))[HISTORY_KEY];if(Array.isArray(saved))history=saved.filter(e=>e&&typeof e.query==='string'&&typeof e.target==='string'&&Number.isFinite(e.weight)&&Number.isFinite(e.updated));}catch{}
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes[HISTORY_KEY]){const value=changes[HISTORY_KEY].newValue;history=Array.isArray(value)?value.filter(e=>e&&Number.isFinite(e.weight)&&Number.isFinite(e.updated)):[];}});
try { usage=(await chrome.storage.local.get('launcherUsage')).launcherUsage||{}; } catch {}
function closeSuggestions(){
  $('#suggestions').hidden=true; $('#search-input').setAttribute('aria-expanded','false'); $('#search-input').removeAttribute('aria-activedescendant');
}
function updateSelection(){
  const rows=$('#suggestions').children;
  Array.from(rows).forEach((row,i)=>{row.classList.toggle('selected',i===selectedSuggestion);row.setAttribute('aria-selected',String(i===selectedSuggestion));});
  if(rows[selectedSuggestion]){$('#search-input').setAttribute('aria-activedescendant',rows[selectedSuggestion].id);rows[selectedSuggestion].scrollIntoView({block:'nearest'});}
}
function resetLauncher(){
  $('#search-input').value='';suggestions=[];selectedSuggestion=0;$('#suggestions').replaceChildren();closeSuggestions();
}
window.addEventListener('pageshow',event=>{if(event.persisted)resetLauncher();});
function launch(item,newTab=false){
  if(!item)return;
  if(item.fill){$('#search-input').value=item.fill;$('#search-input').focus();updateHint();return;}

  if(item.kind==='external'){
    const url=protocolApps.some(a=>a.id===item.id&&approvedLaunch(a,item.url))?item.url:null;if(!url)return;
    if(!window.confirm('Open an external application?\n'+url))return;
    resetLauncher();window.location.assign(url);return;
  }
  if(item.kind==='widget'){resetLauncher();launcherProviders?.open(item);return;}
  if(item.kind==='folder'){resetLauncher();links.openFolder(item.folderId,()=>workspaceNavigation.revealWidget('quick-access'));return;}
  if(!item.url)return;
  const query=$('#search-input').value;
  if(candidateKey(item))historyQueue=historyQueue.catch(console.warn).then(async()=>{
    const key=await queryKey(query);
    const stored=(await chrome.storage.local.get(HISTORY_KEY))[HISTORY_KEY];
    history=recordChoice(Array.isArray(stored)?stored:[],key,item);
    await chrome.storage.local.set({[HISTORY_KEY]:history});
  }).catch(console.warn);
  usage[item.id]=(usage[item.id]||0)+1;
  // Record action frequency only; never persist typed queries or visited URLs here.
  if(item.kind==='search')chrome.storage.local.set({launcherUsage:Object.fromEntries(state.actions.map(a=>[a.id,usage[a.id]||0]))}).catch(console.warn);
  resetLauncher();
  if(newTab)window.open(item.url,'_blank','noopener,noreferrer');else historyQueue.finally(()=>window.location.assign(item.url));
}
function renderActions() {
  const root = $('#engines'); root.replaceChildren();
  for (const action of state.actions) {
    const button = el('button','engine'+(state.preferredAction === action.id ? ' active' : ''),action.name);
    button.type = 'button'; button.title = action.name + ' (' + action.alias + ')';
    button.addEventListener('click', () => { if(!canWrite())return; state.preferredAction = action.id; renderActions(); updateHint(); persist(); $('#search-input').focus(); });
    root.append(button);
  }
}
function updateHint(){
  const input=$('#search-input'), root=$('#suggestions');
  if(hashInput!==input.value){hashInput=input.value;activeHash='';const requested=hashInput;queryKey(requested).then(key=>{if(input.value===requested&&hashInput===requested){activeHash=key;updateHint();}}).catch(console.warn);}
  suggestions=resolve(input.value,{actions:state.actions,preferredAction:state.preferredAction,pinned:state.pinned,bookmarks:links.bookmarkSites,folders:links.bookmarkFolders,providerResults:launcherProviders?.search(input.value)||[],topSites:links.topSites,usage,protocolApps,history,queryHash:activeHash});
  selectedSuggestion=0;root.replaceChildren();
  $('#search-hint').textContent='↑ ↓ Select · Tab Complete · Enter Open · Ctrl+Enter New tab · Esc Close';
  if(!suggestions.length||document.activeElement!==input){closeSuggestions();return;}
  for(const [i,item] of suggestions.entries()){
    const row=el('div','suggestion');row.id='suggestion-'+i;row.setAttribute('role','option');
    const [label,color,icon]=resultAppearance(item,state.actions);
    const kind=el('span','suggestion-kind'),symbol=el('span','suggestion-symbol');
    const paths={folder:'M3 6h7l2 3h9v11H3z',pin:'M16 3l5 5-4 1-3 6-2 2-5-5 2-2 6-3z M9 15l-6 6',bookmark:'M6 3h12v18l-6-4-6 4z',history:'M3 12a9 9 0 1 1 3 7 M3 5v7h7 M12 7v5l3 2',search:'M15 15l5 5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',globe:'M3 12h18 M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 3c-5 5-5 13 0 18 M12 3c5 5 5 13 0 18',app:'M4 4h16v16H4z M4 9h16'};
    symbol.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[icon]+'"/></svg>';
    symbol.setAttribute('aria-hidden','true');kind.style.setProperty('--result-accent',color);kind.append(symbol,el('span','',label));
    row.append(kind,el('span','suggestion-title',item.title),el('span','suggestion-detail',item.detail));
    if(['pinned','bookmark','frequent','url'].includes(item.kind)&&item.url){
      const pin=links.pinButton({url:item.url,title:item.kind==='url'?displayHost(item.url):item.title},()=>{ $('#search-input').focus({preventScroll:true});updateHint(); });
      const bookmark=links.bookmarkButton({url:item.url,title:item.kind==='url'?displayHost(item.url):item.title},()=>{$('#search-input').focus({preventScroll:true});updateHint();});
      bookmark.tabIndex=-1;pin.tabIndex=-1;row.append(bookmark,pin);
    }
    row.addEventListener('pointerdown',e=>e.preventDefault());
    row.addEventListener('click',()=>launch(item));root.append(row);
  }
  root.hidden=false;input.setAttribute('aria-expanded','true');updateSelection();
}
function validateAction(data, existingId) {
  const aliases=parseAliases(data.alias);
  if (!data.name.trim() || !aliases.length) return 'Provide a name and 1–10 unique aliases separated by commas (24 characters each).';
  if (state.actions.some(a => a.id !== existingId && parseAliases(a.alias).some(x=>aliases.includes(x))) || protocolApps.some(a=>aliases.includes(a.alias.toLowerCase()))) return 'Alias already in use.';
  if (!data.template.includes('%s') || !safeUrl(data.template.replaceAll('%s', 'example'))) return 'Use an HTTP(S) URL containing %s.';
  return null;
}
function childModal(){
  const dialog=$('#modal').cloneNode(true);
  dialog.removeAttribute('id');dialog.removeAttribute('open');
  const parts=new Map([...dialog.querySelectorAll('[id]')].map(node=>[node.id,node]));
  const prefix='popup-'+id()+'-';
  for(const [key,node] of parts)node.id=prefix+key;
  for(const node of dialog.querySelectorAll('[for],[aria-labelledby],[aria-describedby]')){
    for(const attr of ['for','aria-labelledby','aria-describedby'])if(node.hasAttribute(attr))node.setAttribute(attr,node.getAttribute(attr).split(' ').map(key=>parts.has(key)?prefix+key:key).join(' '));
  }
  dialog.setAttribute('aria-labelledby',prefix+'modal-title');
  const get=key=>parts.get(key);
  get('modal-cancel').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);
  return {dialog,get};
}
function showModal(title, inputFields, save, nested=false) {
  const {dialog,get}=nested?childModal():{dialog:$('#modal'),get:key=>$('#'+key)};
  get('modal-title').textContent = title; get('modal-error').textContent = '';
  const root = get('modal-fields'); root.replaceChildren();
  for (const field of inputFields) {
    const label = el('label','field'); label.append(el('span','',field.label));
    if(field.key==='color'){
      const preview=el('div','action-color-preview','Search · Example query');
      const picker=createColorPicker({name:field.key,value:field.value,onChange:color=>{preview.style.color=color;}});
      preview.style.color=normalizeColor(field.value);label.append(picker.root,preview);root.append(label);continue;
    }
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
  get('modal-form').onsubmit = event => {
    event.preventDefault();
    const message = save(Object.fromEntries(new FormData(get('modal-form'))));
    if (message) { get('modal-error').textContent = message; return; }
    dialog.close();
  };
  dialog.showModal(); root.querySelector('input')?.focus();
}
function editAction(existing = null, defaults = {}, onSaved = ()=>{}) {
  showModal(existing ? 'Edit '+existing.name : 'Add search action', [
    {key:'name',label:'Name',value:existing?.name ?? defaults.name,placeholder:'Azure DevOps'},
    {key:'alias',label:'Aliases (comma separated)',value:existing?.alias ?? defaults.alias,placeholder:'youtube, yt'},
    {key:'template',label:'URL template (%s)',value:existing?.template ?? defaults.template,placeholder:'https://example.com/search?q=%s'},
    {key:'color',label:'Accent color',value:existing?.color ?? defaults.color},
    {key:'pattern',label:'Automatic suggestions',value:existing?.pattern ?? defaults.pattern,optional:true,options:[['','Alias only','Explicit alias · e.g. emp Juan García'],['always','Always suggest','Suggest for any search text'],['number','Numbers','Suggest for 12345'],['ticket','Ticket IDs','Suggest for ABC-123']],help:'The alias always accepts any text.'}
  ], data => {
    const error = validateAction(data, existing?.id); if (error) return error;
    if(!['','always','number','ticket'].includes(data.pattern.trim()))return 'Choose a valid suggestion pattern.';
    const updated = {id:existing?.id || id(),name:data.name.trim(),alias:parseAliases(data.alias).join(', '),template:data.template.trim(),pattern:data.pattern.trim(),color:normalizeColor(data.color)};
    if(!canWrite())return 'Storage is read-only';
    state.actions = existing ? state.actions.map(a => a.id === existing.id ? updated : a) : [...state.actions,updated];
    renderActions(); updateHint(); persist(); onSaved();
  }, true);
}
function createActionFromUrl(initial='',onSaved=()=>{}){
  const {dialog,get}=childModal(),root=get('modal-fields'),error=get('modal-error');
  get('modal-title').textContent='Create action from URL';error.textContent='';root.replaceChildren();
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
  get('modal-form').onsubmit=event=>{
    event.preventDefault();if(!chosen){error.textContent='Choose a variable first.';return;}
    const host=new URL(input.value).hostname.replace(/^www\./,'');
    editAction(null,{name:host,alias:host.split('.')[0].replace(/[^a-z0-9_-]/gi,'').slice(0,24),template:chosen.template,pattern:chosen.pattern},()=>{dialog.close();onSaved();});
  };
  refresh();dialog.showModal();input.focus();
}
function manageActions() {
  const dialog = $('#modal'); const root = $('#modal-fields'); root.replaceChildren();
  $('#modal-title').textContent = 'Manage search actions'; $('#modal-error').textContent = '';
  const list = el('div','actions-list');
  function refreshList(){const scroll=list.scrollTop;list.replaceChildren();
  for (const action of state.actions) {
    const row = el('div','action-manage-row'); const details = el('div');
    details.append(el('strong','',action.name+' · '+action.alias),el('small','',action.template));
    const edit = el('button','subtle','Edit'); edit.type='button'; edit.addEventListener('click',()=>editAction(action,{},refreshList));
    const remove = el('button','subtle danger','Delete'); remove.type='button'; remove.disabled=state.actions.length===1;
    remove.addEventListener('click',()=>{if(!canWrite())return;state.actions=state.actions.filter(a=>a.id!==action.id);if(state.preferredAction===action.id)state.preferredAction=state.actions[0].id;renderActions();updateHint();persist();refreshList();});
    row.append(details,edit,remove); list.append(row);
  }
  list.scrollTop=scroll;
  }
  refreshList();
  const add=el('button','primary','+ Add search action'); add.type='button'; add.addEventListener('click',()=>editAction(null,{},refreshList));
  const smart=el('button','primary','+ Create from URL');smart.type='button';smart.addEventListener('click',()=>createActionFromUrl('',refreshList));
  const controls=el('div','builder-options');controls.append(smart,add);root.append(list,controls); $('#modal-form').onsubmit=event=>event.preventDefault(); dialog.showModal();
}
$('#modal-cancel').addEventListener('click',()=>$('#modal').close());
$('#manage-engines').addEventListener('click',manageActions);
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
initializeWidgets($('#widget-grid'),{state,el,id,persist,getStorageMode:()=>storageMode,canWrite});
function clock(){ $('#clock').textContent=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit'}).format(new Date()); }
clock();setInterval(clock,30000);
const workspaceNavigation=mountWidgets({canWrite,getWorkspaces:()=>normalizeWorkspaces(state.workspaces,state.layout),saveWorkspaces:workspaces=>{if(!canWrite())return;state.workspaces=workspaces;return persist();}});
renderActions();updateHint();
focusLauncherOnOpen();
launcherProviders=createLauncherProviders(widgets,widget=>({storage:createWidgetData(state,widget.id,persist),...(widget.legacy?{state,persist,el,id,getStorageMode:()=>storageMode,canWrite}:{}),reveal:()=>workspaceNavigation.revealWidget(widget.id),root:document.querySelector('[data-widget="'+widget.id+'"]')}));
await links.initialize();
const nativeButton=el('button','subtle','Apps');nativeButton.type='button';const manageActionsButton=$('#manage-engines');const managementGroup=document.createElement('div');managementGroup.style.display='flex';managementGroup.style.alignItems='center';managementGroup.style.gap='8px';managementGroup.style.marginLeft='auto';managementGroup.style.flexWrap='wrap';manageActionsButton.before(managementGroup);managementGroup.append(nativeButton,manageActionsButton);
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
   label.append(el('small','native-muted','URI · '+a.alias));toggle.type='button';toggle.setAttribute('role','switch');toggle.setAttribute('aria-checked',String(a.enabled));toggle.setAttribute('aria-label','Enable '+a.title);toggle.append(el('span',''));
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
  form.onsubmit=async event=>{event.preventDefault();const a={id:existing?.id||'custom-'+id(),title:name.value.trim(),alias:alias.value.trim().toLowerCase(),url:uri.value.trim(),enabled:existing?.enabled||false};if(approval.checked&&(templateExample(a.url)||customStaticUrl(a.url))){a.approvedUri=a.url;}else{error.textContent='Authorize the application URI first.';return;}if((!existing&&protocolApps.length>=100)||!normalizeApps([a]).length){error.textContent='Enter a name, valid alias and supported URI.';return;}if(protocolApps.some(x=>x.id!==a.id&&x.alias===a.alias)||state.actions.some(x=>parseAliases(x.alias).includes(a.alias))){error.textContent='Alias already in use.';return;}submit.disabled=true;const ok=await save(existing?protocolApps.map(x=>x.id===a.id?a:x):[...protocolApps,a]);submit.disabled=false;if(ok)editor.close();else error.textContent='Could not save application.';};
  buttons.append(cancel,test,submit);form.append(field('Application name',name),field('Launcher alias',alias,'Type this alias in the launcher.'),field('URI or template',uri,'Use %s for a parameter, or enter a fixed URI.'),paramField,preview,approvalLabel,error,buttons);editor.append(el('h2','',existing?'Edit application':'Add application'),form);editor.addEventListener('close',()=>editor.remove());document.body.append(editor);refresh();editor.showModal();
 }
 add.onclick=()=>openEditor(null);
 all.onclick=()=>{only=false;render();};enabled.onclick=()=>{only=true;render();};filters.append(all,enabled);search.oninput=render;
 const close=el('button','subtle','Close');close.onclick=()=>dialog.close();footer.append(close);
 dialog.append(el('h2','','Apps'),el('p','native-muted','Configure application links. Installation is not automatically detected.'),search,filters,list,add,status,footer);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);render();dialog.showModal();
}
nativeButton.addEventListener('click',manageApps);
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes.protocolApps||changes.removedProtocolApps)){if(changes.removedProtocolApps)removedProtocolApps=changes.removedProtocolApps.newValue||[];protocolApps=catalogApps(changes.protocolApps?changes.protocolApps.newValue:protocolApps,removedProtocolApps);updateHint();}});
