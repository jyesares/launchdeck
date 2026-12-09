export function createViewSelector({value='grid',onChange}={}){
 const template=document.createElement('template');template.innerHTML="<div class=\"ui-view-selector\" role=\"group\" aria-label=\"View mode\"><button type=\"button\" data-view=\"grid\" aria-label=\"Grid view\" title=\"Grid view\"><svg viewBox=\"0 0 24 24\"><path d=\"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z\"/></svg></button><button type=\"button\" data-view=\"list\" aria-label=\"List view\" title=\"List view\"><svg viewBox=\"0 0 24 24\"><path d=\"M4 5h2 M9 5h11 M4 12h2 M9 12h11 M4 19h2 M9 19h11\"/></svg></button></div>";
 const root=template.content.firstElementChild;
 setViewSelector(root,value);
 if(onChange)root.addEventListener('click',event=>{const button=event.target.closest('button[data-view]');if(!button||!root.contains(button))return;setViewSelector(root,button.dataset.view);onChange(button.dataset.view);});
 return root;
}
export function setViewSelector(root,value){for(const button of root.querySelectorAll('button[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===value));}

export {createColorPicker} from './color-picker.mjs';

export {iconMarkup} from './icons.mjs';

export {createActionMenu,createCollectionTabs} from './navigation.mjs';

export {createHoverPreview} from './hover-preview.mjs';
