// Opera does not allow third-party new-tab overrides. Only redirect known
// internal start pages; never redirect an empty or arbitrary external URL.
const dashboard = chrome.runtime.getURL('index.html');
const startPages = new Set([
  'chrome://startpageshared', 'chrome://startpageshared/',
  'opera://startpageshared', 'opera://startpageshared/',
  'opera://startpage', 'opera://startpage/', 'opera://newtab', 'opera://newtab/',
  'chrome://startpage', 'chrome://startpage/', 'chrome://newtab', 'chrome://newtab/'
]);
const created = new Set();
function redirect(tabId, url) {
  if (!startPages.has(url)) return;
  created.delete(tabId);
  chrome.tabs.update(tabId, {url: dashboard}).catch(console.warn);
}
chrome.tabs.onCreated.addListener(tab => {
  created.add(tab.id);
  redirect(tab.id, tab.pendingUrl || tab.url);
});
chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  if (!created.has(tabId)) return;
  const url = change.url || tab.pendingUrl || tab.url;
  if (startPages.has(url)) redirect(tabId, url);
  else if (change.status === 'complete' && url && url !== 'about:blank') created.delete(tabId);
});
chrome.tabs.onRemoved.addListener(tabId => created.delete(tabId));
chrome.action.onClicked.addListener(() => chrome.tabs.create({url: dashboard}));
