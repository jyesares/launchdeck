export function mountTasks({root,state,el,id,persist}){
const $=selector=>root.querySelector(selector);
function renderTasks() {
  const root = $('#tasks'); root.replaceChildren();
  $('#task-count').textContent = state.tasks.filter(x => !x.done).length + ' remaining';
  if (!state.tasks.length) root.append(el('p', 'empty', 'No tasks. Enjoy your clear list!'));
  for (const task of state.tasks) {
    const row = el('div', 'task' + (task.done ? ' completed' : ''));
    const checkbox = el('button','task-check',task.done ? '✓' : '');
    checkbox.type = 'button'; checkbox.setAttribute('role','checkbox'); checkbox.setAttribute('aria-checked',String(Boolean(task.done))); checkbox.setAttribute('aria-label','Complete '+task.title);
    checkbox.addEventListener('click', () => { if(navigator.onLine===false)return; task.done = !task.done; checkbox.textContent = task.done ? '✓' : ''; checkbox.setAttribute('aria-checked',String(task.done)); row.classList.toggle('completed',task.done); $('#task-count').textContent = state.tasks.filter(x => !x.done).length + ' remaining'; persist(); });
    const label = el('span', 'task-title', task.title);
    const remove = el('button', 'task-remove', '×'); remove.type = 'button'; remove.setAttribute('aria-label','Delete '+task.title);
    remove.addEventListener('click', () => { if(navigator.onLine===false)return; state.tasks = state.tasks.filter(t => t.id !== task.id); renderTasks(); persist(); });
    row.append(checkbox,label,remove); root.append(row);
  }
}
$('#task-form').addEventListener('submit',event=>{
  event.preventDefault();if(navigator.onLine===false)return;const input=$('#task-input');const title=input.value.trim();if(!title)return;
  state.tasks.unshift({id:id(),title,done:false});input.value='';renderTasks();persist();
});
renderTasks();
}
