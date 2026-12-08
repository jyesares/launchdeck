import {createBookmarkEditor,matchingBookmarks} from './bookmark-editor.mjs';
import libraryWidget from './widgets/quick-access/widget.mjs';
import {createQuickAccess} from './widgets/quick-access/controller.mjs';
export function createLinkService({$,state,el,id,safeUrl,displayHost,favicon,persist,showModal}){
let bookmarkSites=[],bookmarkTree=[],topSites=[];
function siteIcon(url,className){
 const wrapper=el('span',className+' site-icon');
 wrapper.setAttribute('aria-hidden','true');
 const fallback=el('span','site-icon-fallback',(displayHost(url).replace(/^www\./i,'')[0]||'?').toUpperCase());
 const image=el('img');image.alt='';
 image.addEventListener('load',()=>wrapper.classList.add('has-icon'));
 image.addEventListener('error',()=>{wrapper.classList.remove('has-icon');image.remove();});
 wrapper.append(fallback,image);image.src=favicon(url);
 return wrapper;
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
  render(); persist();
}
function pinButton(site,onChange=()=>{}) {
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
  button.addEventListener('click', event => {
    event.stopPropagation();
    if (isPinned(site.url)) {
      state.pinned = state.pinned.filter(p => safeUrl(p.url) !== safeUrl(site.url));
      refreshPins();
    } else {
      const error = addPin(site);
      if (error) {window.alert(error);return;}
    }
    onChange();
  });
  return button;
}
const editBookmark=createBookmarkEditor({api:chrome.bookmarks,el,getTree:()=>bookmarkTree,refresh:refreshBookmarks,onRename:(bookmark,title)=>{let changed=false;for(const pin of state.pinned){if(safeUrl(pin.url)===safeUrl(bookmark.url)){pin.title=title;changed=true;}}if(changed)refreshPins();}});
function bookmarkButton(site,onDone=()=>{}){
 const saved=matchingBookmarks(bookmarkTree,site.url).length>0;
 const b=el('button','bookmark-toggle'+(saved?' is-bookmarked':''));b.type='button';b.title=saved?'Manage bookmark':'Save bookmark';b.setAttribute('aria-label',b.title);
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
 b.onclick=e=>{e.stopPropagation();editBookmark(site,onDone);};return b;
}
function shortcut(site) {
  const wrapper = el('div', 'shortcut');
  const a = el('a', 'shortcut-link'); a.href = site.url; a.title = site.title || site.url; a.rel = 'noopener noreferrer';
  const image = siteIcon(site.url,'favicon');
  a.append(image, el('span', 'shortcut-title', site.title || displayHost(site.url))); wrapper.append(a);
  wrapper.append(bookmarkButton(site),pinButton(site));
  return wrapper;
}
function flatten(nodes, acc = []) {
  for (const node of nodes) {
    if (node.url && safeUrl(node.url)) acc.push({title:node.title, url:node.url});
    if (node.children) flatten(node.children, acc);
  }
  return acc;
}

async function moveBookmark(sourceId,targetId,where){
 const [source]=await chrome.bookmarks.get(sourceId),[target]=await chrome.bookmarks.get(targetId);
 if(!source||!target||source.unmodifiable||target.unmodifiable||source.parentId==='0'||sourceId===targetId)throw Error('This bookmark cannot be moved.');
 const parentId=where==='folder'?target.id:target.parentId;
 if(!parentId||parentId==='0'||(where==='folder'&&target.url))throw Error('Choose a writable bookmark folder.');
 let cursor=parentId;while(cursor&&cursor!=='0'){if(cursor===sourceId)throw Error('Cannot move a folder inside itself.');const [parent]=await chrome.bookmarks.get(cursor);if(!parent||parent.unmodifiable)throw Error('Folder is not writable.');cursor=parent.parentId;}
 const destination={parentId};if(where!=='folder'){let index=target.index+(where==='after'?1:0);if(source.parentId===parentId&&source.index<index)index--;destination.index=index;}
 await chrome.bookmarks.move(sourceId,destination);await refreshBookmarks();
}
const controllers=new Set();
function makeController(select){return createQuickAccess({$:select,state,el,safeUrl,shortcut,showModal,addPin,getTopSites:()=>topSites,getBookmarkTree:()=>bookmarkTree,persist,moveBookmark});}
const library=makeController($);controllers.add(library);
function render(){for(const controller of controllers)controller();}
function bookmarkFolders(){const result=[];function visit(nodes,path=[],names=[]){for(const n of nodes){if(n.url)continue;const title=n.title||'Folder',next=[...path,n.id],labels=[...names,title];result.push({id:n.id,title,detail:labels.join(' › '),path:next});visit(n.children||[],next,labels);}}visit(bookmarkTree.flatMap(n=>n.children||[]));return result;}
function openFolder(id,reveal){const folder=bookmarkFolders().find(f=>f.id===id);if(!folder)return;if(reveal()){library.openFolder(folder.path);return;}
 const dialog=el('dialog','library-explorer'),header=el('div','section-heading inline'),close=el('button','subtle','Close'),root=el('div','library-explorer-content');close.type='button';close.onclick=()=>dialog.close();header.append(el('h2','','Bookmark explorer'),close);dialog.append(header,root);libraryWidget.mount(root);root.querySelector('[data-widget]').removeAttribute('data-widget');const parts=new Map([...root.querySelectorAll('[id]')].map(n=>['#'+n.id,n]));for(const n of parts.values()){n.classList.add(n.id);n.removeAttribute('id');}const controller=makeController(selector=>parts.get(selector));controllers.add(controller);dialog.addEventListener('close',()=>{controllers.delete(controller);dialog.remove();},{once:true});document.body.append(dialog);dialog.showModal();controller.openFolder(folder.path);
}
async function refreshBookmarks(){try{bookmarkTree=await chrome.bookmarks.getTree();bookmarkSites=flatten(bookmarkTree);}catch(e){console.warn('Bookmarks unavailable',e);}render();}
async function initialize(){render();
try{topSites=await chrome.topSites.get();}catch(e){console.warn('Top sites unavailable',e);}render();
await refreshBookmarks();
chrome.bookmarks?.onCreated?.addListener(refreshBookmarks);
chrome.bookmarks?.onRemoved?.addListener(refreshBookmarks);
chrome.bookmarks?.onChanged?.addListener(refreshBookmarks);
chrome.bookmarks?.onMoved?.addListener(refreshBookmarks);
chrome.bookmarks?.onChildrenReordered?.addListener(refreshBookmarks);
}
return {initialize,pinButton,bookmarkButton,openFolder,get bookmarkFolders(){return bookmarkFolders();},get bookmarkSites(){return bookmarkSites;},get topSites(){return topSites;}};
}
