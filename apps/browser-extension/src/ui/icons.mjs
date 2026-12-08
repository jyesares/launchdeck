const paths={
 'more':'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
 'copy':'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
 'archive':'<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v12h14V8m-9 4h4"/>',
 'restore':'<path d="M3 12a9 9 0 1 1 3 7M3 4v8h8"/>',
 'note':'<path d="M5 3h14v12l-6 6H5zM13 21v-6h6M8 8h8M8 12h5"/>',
 'arrow-left':'<path d="m12 19-7-7 7-7M19 12H5"/>',
 'maximize':'<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/>',
 'pin':'<path d="M16 9V4l1-1H7l1 1v5c0 1.1-.9 2-2 2H5v3h14v-3h-1c-1.1 0-2-.9-2-2ZM12 14v7"/>',
 'trash':'<path d="M3 6h18M19 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6m3 0V3h8v3m-6 4v7m4-7v7"/>',
 'bold':'<path d="M6 4h8a4 4 0 0 1 0 8H6zm0 8h9a4 4 0 0 1 0 8H6z"/>',
 'italic':'<path d="M19 4h-9m4 16H5M15 4 9 20"/>',
 'heading':'<path d="M4 5v14M16 5v14M4 12h12"/>',
 'list':'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
 'code':'<path d="m8 6-6 6 6 6m8-12 6 6-6 6"/>'
};
export function iconMarkup(name){if(!Object.hasOwn(paths,name))throw new Error('Unknown icon: '+name);return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';}
