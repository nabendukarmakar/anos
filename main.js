const { app, BrowserWindow, globalShortcut, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

let mainWindow;
let addTodoWindow;
let todos = [];

function getTodosFilePath() {
  return path.join(app.getPath('userData'), 'todos.json');
}

function loadTodos() {
  try {
    const raw = fs.readFileSync(getTodosFilePath(), 'utf8');
    todos = JSON.parse(raw);
  } catch {
    todos = [];
  }
}

function saveTodos() {
  fs.writeFileSync(getTodosFilePath(), JSON.stringify(todos, null, 2), 'utf8');
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 720,
    height: 560,
    title: 'Todo Tracker',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'ui', 'index.html'));
}

function openAddTodoDialog() {
  if (addTodoWindow && !addTodoWindow.isDestroyed()) {
    addTodoWindow.focus();
    return;
  }

  addTodoWindow = new BrowserWindow({
    width: 420,
    height: 360,
    parent: mainWindow,
    modal: true,
    show: false,
    resizable: false,
    title: 'Add Todo',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  addTodoWindow.loadFile(path.join(__dirname, 'ui', 'add-todo.html'));
  addTodoWindow.once('ready-to-show', () => addTodoWindow.show());
  addTodoWindow.on('closed', () => {
    addTodoWindow = null;
  });
}

app.whenReady().then(() => {
  loadTodos();
  createMainWindow();

  globalShortcut.register('CommandOrControl+Alt+Space', () => {
    openAddTodoDialog();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('todos:get', () => todos);

ipcMain.handle('todos:add', (_event, payload) => {
  const todo = {
    id: Date.now(),
    title: payload.title,
    details: payload.details || '',
    priority: payload.priority || 'medium',
    dueDate: payload.dueDate || '',
    createdAt: new Date().toISOString(),
    done: false,
  };
  todos.unshift(todo);
  saveTodos();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('todos:updated', todos);
  }
  if (addTodoWindow && !addTodoWindow.isDestroyed()) {
    addTodoWindow.close();
  }
  return todo;
});

ipcMain.handle('todos:toggle', (_event, id) => {
  todos = todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo));
  saveTodos();
  return todos;
});
