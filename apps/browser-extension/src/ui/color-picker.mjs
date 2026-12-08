import {palette,normalizeColor} from './colors.mjs';
export function createColorPicker({value,name,compact=false,onChange=()=>{}}={}){
 const root=document.createElement('div');root.className='ui-color-picker'+(compact?' compact':'');
 const panel=document.createElement('div');panel.className='ui-color-panel';
 const swatches=document.createElement('div');swatches.className='action-swatches';
 const input=document.createElement('input');input.type='color';if(name)input.name=name;input.setAttribute('aria-label','Custom accent color');
 const trigger=document.createElement('button');trigger.type='button';trigger.className='ui-color-trigger';trigger.title='Choose color';trigger.setAttribute('aria-label','Choose color');trigger.setAttribute('aria-expanded','false');
 function setValue(value){input.value=normalizeColor(value);trigger.style.setProperty('--swatch',input.value);for(const button of swatches.children)button.setAttribute('aria-pressed',String(button.dataset.color===input.value));}
 function close(){panel.hidden=compact;trigger.setAttribute('aria-expanded','false');}
 function change(value){setValue(value);onChange(input.value);}
 for(const color of palette){const button=document.createElement('button');button.type='button';button.className='action-swatch';button.dataset.color=color;button.style.background=color;button.setAttribute('aria-label',color);button.onclick=()=>{change(color);if(compact){close();trigger.focus();}};swatches.append(button);}
 input.oninput=()=>change(input.value);
 const custom=document.createElement('label');custom.className='ui-custom-color';const caption=document.createElement('span');caption.textContent='Custom color';custom.append(caption,input);panel.append(swatches,custom);if(compact){root.append(trigger);trigger.onclick=()=>{panel.hidden=!panel.hidden;trigger.setAttribute('aria-expanded',String(!panel.hidden));};root.addEventListener('focusout',event=>{if(event.relatedTarget&&!root.contains(event.relatedTarget))close();});root.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden){event.stopPropagation();event.preventDefault();close();trigger.focus();}});}
 root.append(panel);close();setValue(value);
 return {root,setValue,setDisabled(disabled){trigger.disabled=input.disabled=disabled;for(const button of swatches.children)button.disabled=disabled;if(disabled)close();}};
}
