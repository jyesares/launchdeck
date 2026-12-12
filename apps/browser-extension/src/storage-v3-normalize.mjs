import {normalizeWidgetData} from './widget-data.mjs';
import {normalizeWorkspaces} from './workspaces.mjs';
import {normalizeLayout} from './widget-layout.mjs';
const DEFAULT_ACTIONS = [
  { id: 'google', name: 'Google', alias: 'g', template: 'https://www.google.com/search?q=%s' },
  { id: 'github', name: 'GitHub', alias: 'gh', template: 'https://github.com/search?q=%s' },
  { id: 'npm', name: 'npm', alias: 'npm', template: 'https://www.npmjs.com/search?q=%s' },
];

export function normalizeV3(raw) {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    pinned: Array.isArray(obj.pinned) ? obj.pinned.filter(p => p && typeof p.url === 'string').slice(0, 60) : [],
    notes: Array.isArray(obj.notes) ? obj.notes.filter(n => n && typeof n.id === 'string' && typeof n.title === 'string' && typeof n.body === 'string') : typeof obj.note === 'string' && obj.note.length ? [{id:'legacy-note',title:'Quick note',body:obj.note}] : [],
    tasks: Array.isArray(obj.tasks) ? obj.tasks.filter(t => t && typeof t.title === 'string').slice(0, 200) : [],
    actions: Array.isArray(obj.actions) && obj.actions.length ? obj.actions.filter(a => a && typeof a.template === 'string') : DEFAULT_ACTIONS.map(a => ({ ...a })),
    layout: normalizeLayout(obj.layout),
    ...(Array.isArray(obj.workspaces)?{workspaces:normalizeWorkspaces(obj.workspaces,obj.layout)}:{}),
    widgetData:normalizeWidgetData(obj.widgetData),
    preferredAction: typeof obj.preferredAction === 'string' ? obj.preferredAction : 'google',
  };
}

