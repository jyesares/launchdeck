const KEY = 'launchdeck.v1';

const DEFAULT_ACTIONS = [
  { id: 'google', name: 'Google', alias: 'g', template: 'https://www.google.com/search?q=%s' },
  { id: 'github', name: 'GitHub', alias: 'gh', template: 'https://github.com/search?q=%s' },
  { id: 'npm', name: 'npm', alias: 'npm', template: 'https://www.npmjs.com/search?q=%s' },
];

function normalize(raw) {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    pinned: Array.isArray(obj.pinned) ? obj.pinned.filter(p => p && typeof p.url === 'string').slice(0, 60) : [],
    note: typeof obj.note === 'string' ? obj.note : '',
    tasks: Array.isArray(obj.tasks) ? obj.tasks.filter(t => t && typeof t.title === 'string').slice(0, 200) : [],
    actions: Array.isArray(obj.actions) && obj.actions.length ? obj.actions.filter(a => a && typeof a.template === 'string') : DEFAULT_ACTIONS.map(a => ({ ...a })),
    preferredAction: typeof obj.preferredAction === 'string' ? obj.preferredAction : 'google',
  };
}

export async function loadState() {
  try {
    const synced = await chrome.storage.sync.get(KEY);
    if (synced[KEY]) return { state: normalize(synced[KEY]), mode: 'sync' };
  } catch (error) { console.warn('Chrome Sync unavailable', error); }
  try {
    const local = await chrome.storage.local.get(KEY);
    return { state: normalize(local[KEY]), mode: 'local' };
  } catch (error) { console.warn('Local storage unavailable', error); }
  return { state: normalize(null), mode: 'memory' };
}

export async function saveState(state) {
  const data = normalize(state);
  try {
    await chrome.storage.sync.set({ [KEY]: data });
    return 'sync';
  } catch (error) {
    console.warn('Sync write failed; using local storage', error);
    try { await chrome.storage.local.set({ [KEY]: data }); return 'local'; }
    catch (localError) { console.warn('Local write failed', localError); return 'memory'; }
  }
}
