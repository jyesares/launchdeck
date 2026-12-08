import {createPinned} from './widgets/pinned/controller.mjs';
import {createFrequent} from './widgets/frequent/controller.mjs';
import {createBookmarks} from './widgets/bookmarks/controller.mjs';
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
  const image = siteIcon(site.url,'favicon');
  a.append(image, el('span', 'shortcut-title', site.title || displayHost(site.url))); wrapper.append(a);
  wrapper.append(pinButton(site));
  return wrapper;
}
function flatten(nodes, acc = []) {
  for (const node of nodes) {
    if (node.url && safeUrl(node.url)) acc.push({title:node.title, url:node.url});
    if (node.children) flatten(node.children, acc);
  }
  return acc;
}

const renderPinned=createPinned({$,state,el,safeUrl,shortcut,showModal,addPin});
const renderTopSites=createFrequent({$,getTopSites:()=>topSites,el,safeUrl,shortcut});
const renderBookmarks=createBookmarks({$,getBookmarkSites:()=>bookmarkSites,getBookmarkTree:()=>bookmarkTree,el,safeUrl,displayHost,siteIcon,pinButton});
async function initialize(){renderPinned();
try{topSites=await chrome.topSites.get();}catch(e){console.warn('Top sites unavailable',e);}renderTopSites();
async function refreshBookmarks(){try{bookmarkTree=await chrome.bookmarks.getTree();bookmarkSites=flatten(bookmarkTree);}catch(e){console.warn('Bookmarks unavailable',e);}renderBookmarks($('#bookmark-filter').value);}
await refreshBookmarks();
chrome.bookmarks?.onCreated?.addListener(refreshBookmarks);
chrome.bookmarks?.onRemoved?.addListener(refreshBookmarks);
chrome.bookmarks?.onChanged?.addListener(refreshBookmarks);
chrome.bookmarks?.onMoved?.addListener(refreshBookmarks);
chrome.bookmarks?.onChildrenReordered?.addListener(refreshBookmarks);
}
return {initialize,get bookmarkSites(){return bookmarkSites;},get topSites(){return topSites;}};
}
