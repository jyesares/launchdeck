// Pure launcher resolver. No browser APIs or side effects.
export function httpUrl(value) {
  try { const u=new URL(value); return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null; } catch { return null; }
}
export function resolve(input,{actions=[],preferredAction,pinned=[],bookmarks=[],topSites=[],usage={},native=[]}={}) {
  const q=input.trim(); if(!q)return [];
  const lower=q.toLowerCase(), split=q.match(/^@?([^\s]+)\s+(.+)$/);
  const explicit=split&&actions.find(a=>a.alias.toLowerCase()===split[1].toLowerCase());
  const results=[];
  function search(a,query,score) {
    if(!a||!query)return;
    const url=httpUrl(a.template.replaceAll('%s',encodeURIComponent(query)));
    if(url)results.push({kind:'search',id:a.id,title:a.name+' · '+query,detail:url,url,score});
  }
  if(explicit){search(explicit,split[2].trim(),1000);return results;}
  for(const a of native){if(a.id===lower||a.title.toLowerCase().includes(lower)||(a.alias&&a.alias.toLowerCase().startsWith(lower)))results.push({kind:'native',id:a.id,title:a.title,detail:'Open local application',score:950});}
  const direct=httpUrl(q)||(/^[\w-]+(?:\.[\w-]+)+(?:[/:?#][^\s]*)?$/.test(q)&&!/^\d+(?:\.\d+)+$/.test(q)?httpUrl('https://'+q):null);
  if(direct)results.push({kind:'url',id:direct,title:'Open website',detail:direct,url:direct,score:900});
  for(const [kind,sites,base] of [['pinned',pinned,140],['bookmark',bookmarks,100],['frequent',topSites,80]]) {
    for(const s of sites) {
      const url=httpUrl(s.url); if(!url)continue;
      const title=s.title||url;
      if((title+' '+url).toLowerCase().includes(lower))results.push({kind,id:url,title,detail:url,url,score:base+(title.toLowerCase().startsWith(lower)?30:0)});
    }
  }
  for(const a of actions){
    if(a.alias.toLowerCase().startsWith(lower.replace(/^@/,'')) && lower.replace(/^@/,'').length>0)results.push({kind:'alias',id:a.id,title:a.name,detail:'Type a query after '+a.alias,fill:a.alias+' ',score:800});
    if(a.pattern==='number'&&/^\d+$/.test(q))search(a,q,300);
    if(a.pattern==='ticket'&&/^[a-z]+-\d+$/i.test(q))search(a,q,300);
  }
  search(actions.find(a=>a.id===preferredAction)||actions[0],q,60);
  results.sort((a,b)=>(b.score+Math.min(20,usage[b.id]||0))-(a.score+Math.min(20,usage[a.id]||0)));
  const seen=new Set();return results.filter(r=>{const key=r.kind==='native'?'native:'+r.id:r.url||r.fill;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,8);
}
