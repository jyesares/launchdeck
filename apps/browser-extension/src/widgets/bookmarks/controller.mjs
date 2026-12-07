export function createBookmarks({$,getBookmarkSites,getBookmarkTree,el,safeUrl,displayHost,favicon,pinButton}){
function renderBookmarks(filter = '') {
  const root = $('#bookmarks'); root.replaceChildren();
  const matches = getBookmarkSites().filter(x => (x.title + ' ' + x.url).toLowerCase().includes(filter.toLowerCase())).slice(0, 30);
  $('#bookmark-count').textContent = getBookmarkSites().length + ' links';
  if (!matches.length) root.append(el('p', 'empty', getBookmarkSites().length ? 'No matching bookmarks.' : 'No bookmarks found or permission unavailable.'));
  for (const site of matches) {
    const link = el('a', 'bookmark'); link.href = site.url; link.rel = 'noopener noreferrer';
    const img = el('img', 'small-favicon'); img.alt = ''; img.src = favicon(site.url);
    const labels = el('div', 'bookmark-labels');
    labels.append(el('span', '', site.title || displayHost(site.url)), el('small', '', displayHost(site.url)));
    link.append(img, labels);
    const row = el('div', 'bookmark-row'); row.append(link, pinButton(site)); root.append(row);
  }
}
const explore=el('button','subtle','Explore folders');explore.type='button';$('#bookmark-count').before(explore);
explore.onclick=()=>{
 const dialog=el('dialog','native-manager'),search=el('input','native-search'),crumb=el('div','builder-options'),list=el('div','bookmark-list'),controls=el('div','builder-options');
 search.placeholder='Search all bookmarks…';search.setAttribute('aria-label','Search all bookmarks');
 let path=[],grid=false;
 const button=(title,fn)=>{const b=el('button','subtle',title);b.type='button';b.onclick=fn;return b;};
 const roots=()=>getBookmarkTree().flatMap(n=>n.children||[]);
 function render(){
  crumb.replaceChildren(button('Bookmarks',()=>{path=[];search.value='';render();}));
  path.forEach((folder,i)=>crumb.append(button(folder.title||'Folder',()=>{path=path.slice(0,i+1);search.value='';render();})));
  const q=search.value.trim().toLowerCase();
  const nodes=q?getBookmarkSites().filter(n=>(n.title+' '+n.url).toLowerCase().includes(q)):path.at(-1)?.children||roots();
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


$('#bookmark-filter').addEventListener('input',event=>renderBookmarks(event.target.value));
return renderBookmarks;
}
