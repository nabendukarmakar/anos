const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('todoApp', {
  getTodos: () => ipcRenderer.invoke('todos:get'),
  addTodo: (payload) => ipcRenderer.invoke('todos:add', payload),
  toggleTodo: (id) => ipcRenderer.invoke('todos:toggle', id),
  onTodosUpdated: (cb) => ipcRenderer.on('todos:updated', (_event, todos) => cb(todos)),
});
