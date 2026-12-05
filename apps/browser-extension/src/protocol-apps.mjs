import {approvedAppUrl} from './launcher.mjs';
export const presets=[
 {id:'spotify-search',title:'Spotify Search',alias:'spotify',url:'spotify:search:%s'},
 {id:'steam-game',title:'Steam Launch Game',alias:'game',url:'steam://run/%s'},
 {id:'steam-store',title:'Steam Store',alias:'steam',url:'steam://store/730'},
 {id:'rust',title:'Rust',alias:'rust',url:'steam://run/252490'},
 {id:'cs2',title:'Counter-Strike 2',alias:'cs2',url:'steam://run/730'},
 {id:'vscode-settings',title:'VS Code Font Settings',alias:'vscode',url:'vscode://settings/editor.fontSize'}
];
export function normalizeApps(raw){
 if(!Array.isArray(raw))return [];
 const seen=new Set();
 return raw.slice(0,100).filter(a=>a&&typeof a.id==='string'&&/^[a-z0-9-]{1,80}$/.test(a.id)&&typeof a.title==='string'&&a.title.trim().length>0&&a.title.length<=100&&typeof a.alias==='string'&&/^[a-z0-9_-]{1,32}$/i.test(a.alias)&&approvedAppUrl(a)&&!seen.has(a.id)&&seen.add(a.id)).map(a=>({id:a.id,title:a.title.trim(),alias:a.alias.toLowerCase(),url:a.url,...(a.approvedUri===a.url?{approvedUri:a.url}:{}),enabled:a.enabled===true}));
}
export function catalogApps(raw,removed=[]){
 const saved=normalizeApps(raw);
 return [...presets.filter(p=>!removed.includes(p.id)).map(p=>saved.find(a=>a.id===p.id)||{...p,enabled:false}),...saved.filter(a=>!removed.includes(a.id)&&!presets.some(p=>p.id===a.id))];
}
