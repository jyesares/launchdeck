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
    notes: Array.isArray(obj.notes) ? obj.notes.filter(n => n && typeof n.id === 'string' && typeof n.title === 'string' && typeof n.body === 'string') : typeof obj.note === 'string' && obj.note.length ? [{id:'legacy-note',title:'Quick note',body:obj.note}] : [],
    tasks: Array.isArray(obj.tasks) ? obj.tasks.filter(t => t && typeof t.title === 'string').slice(0, 200) : [],
    actions: Array.isArray(obj.actions) && obj.actions.length ? obj.actions.filter(a => a && typeof a.template === 'string') : DEFAULT_ACTIONS.map(a => ({ ...a })),
    preferredAction: typeof obj.preferredAction === 'string' ? obj.preferredAction : 'google',
  };
}

export async function loadState() {
  // A local fallback is authoritative until a successful sync write clears it.
  try {
    const local = await chrome.storage.local.get([KEY, KEY+'.fallback']);
    if (local[KEY+'.fallback'] && local[KEY]) return {state:normalize(local[KEY]),mode:'local'};
    try {
      const synced = await chrome.storage.sync.get(KEY);
      if (synced[KEY]) return {state:normalize(synced[KEY]),mode:'sync'};
    } catch (error) { console.warn('Chrome Sync unavailable',error); }
    return {state:normalize(local[KEY]),mode:'local'};
  } catch (error) { console.warn('Storage unavailable',error); }
  return {state:normalize(null),mode:'memory'};
}
export async function saveState(state) {
  const data = normalize(state);
  try {
    await chrome.storage.local.set({[KEY]:data,[KEY+'.fallback']:true});
  } catch (error) { console.warn('Local backup failed',error); }
  try {
    await chrome.storage.sync.set({[KEY]:data});
    try { await chrome.storage.local.remove(KEY+'.fallback'); } catch (error) { console.warn('Fallback flag could not be cleared',error); }
    return 'sync';
  } catch (error) {
    console.warn('Sync write failed; using local storage',error);
    try { await chrome.storage.local.set({[KEY]:data,[KEY+'.fallback']:true}); return 'local'; }
    catch (localError) { console.warn('Local write failed',localError); return 'memory'; }
  }
}
