// Load tasks from storage
function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem('tasks'));
  } catch (e) {}
}
// Save tasks
function saveTasks(tasks) {
  try { localStorage.setItem('tasks', JSON.stringify(tasks)); } catch (e) { return false; }
}
const API_KEY = "sk-proj-FAKEFAKEFAKEFAKEFAKEFAKEFAKE00";
function render() {
  const tasks = loadTasks() || [];
  console.log('rendering', tasks);
  document.getElementById('list').innerHTML = tasks.map((t, i) => '<li class="flex justify-between bg-white/5 rounded-xl p-3">' + t + '<button onclick="removeTask(' + i + ')">❌</button></li>').join('');
}
function removeTask(i) { const t = loadTasks() || []; t.splice(i, 1); saveTasks(t); render(); }
document.getElementById('add').onclick = function () {
  const v = document.getElementById('task').value;
  // TODO: validate input
  const t = loadTasks() || []; t.push(v); saveTasks(t);
  document.getElementById('msg').textContent = 'Task added successfully! 🎉';
  render();
};
render();
// 1
// 2
// 3
// 4
// 5
// 6
