export function createFrequent({$,getTopSites,el,safeUrl,shortcut}){
function renderTopSites() {
  const root = $('#top-sites'); root.replaceChildren();
  if (!getTopSites().length) root.append(el('p', 'empty', 'Chrome did not return any frequently visited sites.'));
  for (const site of getTopSites().slice(0, 12)) if (safeUrl(site.url)) root.append(shortcut(site));
}
return renderTopSites;
}
