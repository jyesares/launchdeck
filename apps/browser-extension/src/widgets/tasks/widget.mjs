import {mountTasks} from './controller.mjs';
export default {
 id:"tasks", label:"Tasks", width:1, version:1, legacy:true,
 initialize:mountTasks,
 mount(root){root.innerHTML="<section class=\"panel\" data-widget=\"tasks\"><div class=\"section-heading inline\"><h2>Tasks</h2><span id=\"task-count\" class=\"muted\"></span></div><form id=\"task-form\" class=\"inline-form\"><label class=\"sr-only\" for=\"task-input\">New task</label><input id=\"task-input\" placeholder=\"Add a task…\" required><button type=\"submit\" class=\"primary\">Add</button></form><div id=\"tasks\" class=\"task-list\"></div></section>";return ()=>root.replaceChildren();}
};
