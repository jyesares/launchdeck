// Deliberately limited Markdown subset; never interpret user text as HTML.
export function parseTags(value){return [...new Set(String(value).split(',').map(t=>t.trim().toLowerCase()).filter(Boolean).map(t=>t.slice(0,40)))].slice(0,12);}
export function renderMarkdown(root,source){
 root.replaceChildren();
 function inline(parent,text){const pattern=/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;let offset=0;for(const match of text.matchAll(pattern)){parent.append(document.createTextNode(text.slice(offset,match.index)));const token=match[0],strong=token.startsWith('**'),node=document.createElement(strong?'strong':token.startsWith('`')?'code':'em');node.textContent=token.slice(strong?2:1,strong?-2:-1);parent.append(node);offset=match.index+token.length;}parent.append(document.createTextNode(text.slice(offset)));}
 let list=null;for(const line of String(source).split('\n')){const bullet=line.match(/^\s*[-*+] (.*)$/);if(bullet){if(!list){list=document.createElement('ul');root.append(list);}const li=document.createElement('li');inline(li,bullet[1]);list.append(li);continue;}list=null;const heading=line.match(/^(#{1,3}) (.*)$/);const node=document.createElement(heading?'h'+heading[1].length:'p');inline(node,heading?heading[2]:line);root.append(node);}
}
