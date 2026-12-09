import {normalize} from './storage-v2.mjs';
function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,canonical(value[k])]));return value;}
export function samePersistedState(a,b){return JSON.stringify(canonical(normalize(a)))===JSON.stringify(canonical(normalize(b)));}
