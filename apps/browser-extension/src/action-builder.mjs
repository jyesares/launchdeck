import { httpUrl } from './launcher.mjs';

// Keep the original URL spelling and replace exactly the selected occurrence.
export function buildTemplate(raw,start,end) {
  const url=raw.trim();
  if(raw!==url || !httpUrl(url))throw Error('Paste a valid HTTP(S) URL without surrounding spaces or credentials.');
  const boundary=url.match(/^https?:\/\/[^/?#]+/i)?.[0].length;
  if(!boundary || !Number.isInteger(start)||!Number.isInteger(end)||start<boundary||end<=start||end>url.length)throw Error('Select a variable in the path, query or fragment, not the hostname.');
  const selected=url.slice(start,end);
  if(/[/?#&=]/.test(selected)||/%(?![0-9a-f]{2})/i.test(selected))throw Error('Select one complete value, without URL separators.');
  if(/%(?:[0-9a-f])?$/i.test(url.slice(0,start))||/%(?:[0-9a-f])?$/i.test(selected))throw Error('Do not split an encoded character.');
  if(url.includes('%s'))throw Error('Use a concrete example URL, not a template.');
  const template=url.slice(0,start)+'%s'+url.slice(end);
  let value;try{value=decodeURIComponent(selected);}catch{throw Error('Select a complete encoded value.');}
  const pattern=/^\d+$/.test(value)?'number':/^[a-z]+-\d+$/i.test(value)?'ticket':'';
  return {template,value,pattern};
}
export function candidates(raw){
  const boundary=raw.match(/^https?:\/\/[^/?#]+/i)?.[0].length;
  if(!boundary||!httpUrl(raw))return [];
  const result=[];
  for(const match of raw.slice(boundary).matchAll(/[^/?#&=]+/g)){
    const start=boundary+match.index,end=start+match[0].length;
    try{const item=buildTemplate(raw,start,end);if(item.pattern||raw[start-1]==='=')result.push({...item,start,end});}catch{}
  }
  return result.slice(0,20);
}
