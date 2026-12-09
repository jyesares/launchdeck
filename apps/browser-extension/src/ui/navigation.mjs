import {iconMarkup} from './icons.mjs';
export function createCollectionTabs(items,{value,onChange,label='Collections'}={}){
 const root=document.createElement('nav');root.className='ui-collection-tabs';root.setAttribute('aria-label',label);
 function setValue(value){for(const b of root.children)b.setAttribute('aria-pressed',String(b.dataset.value===value));}
 for(const item of items){const b=document.createElement('button');b.type='button';b.dataset.value=item.value;if(item.icon)b.innerHTML=iconMarkup(item.icon);const text=document.createElement('span');text.textContent=item.label;b.append(text);b.onclick=()=>{setValue(item.value);onChange?.(item.value);};root.append(b);}setValue(value);return {root,setValue};
}
export function createActionMenu({label='More actions',onAction}={}){
 const root=document.createElement('div');root.className='ui-action-menu';
 const trigger=document.createElement('button');trigger.type='button';trigger.className='ui-action-trigger';trigger.innerHTML=iconMarkup('more');trigger.title=label;trigger.setAttribute('aria-label',label);trigger.setAttribute('aria-expanded','false');
 const panel=document.createElement('div');panel.className='ui-action-panel';panel.hidden=true;
 function close(focus=false){panel.hidden=true;trigger.setAttribute('aria-expanded','false');if(focus)trigger.focus();}
 trigger.onclick=()=>{if(!panel.hidden){close();return;}panel.hidden=false;trigger.setAttribute('aria-expanded','true');panel.firstElementChild?.focus();};
 root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget))close();});
 root.addEventListener('keydown',e=>{if(panel.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}else if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const buttons=[...panel.children],index=buttons.indexOf(document.activeElement);buttons[(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();}});
 function setItems(items){close();panel.replaceChildren();for(const item of items){const b=document.createElement('button');b.type='button';if(item.icon)b.innerHTML=iconMarkup(item.icon);const text=document.createElement('span');text.textContent=item.label;b.append(text);b.classList.toggle('danger',!!item.danger);b.onclick=()=>{close(true);onAction?.(item.value);};panel.append(b);}}
 root.append(trigger,panel);return {root,setItems,setDisabled(value){trigger.disabled=value;if(value)close();}};
}
