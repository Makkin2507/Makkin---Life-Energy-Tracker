const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const isDev = require('electron-is-dev');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(__dirname, '../icon/icon.png'),
    autoHideMenuBar: true,
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// --- Data Persistence ---

// Determine the path to save data.
// In development, we use the project root/data.
// In production (portable exe), we want to use the directory where the exe is located.
const getDataPath = () => {
  if (isDev) {
    return path.join(__dirname, '../data');
  } else {
    // process.execPath is the path to the executable.
    return path.join(path.dirname(process.execPath), 'data');
  }
};

const ensureDataDir = () => {
  const dataPath = getDataPath();
  if (!fs.existsSync(dataPath)) {
    fs.mkdirSync(dataPath, { recursive: true });
  }
  return dataPath;
};

ipcMain.handle('load-state', async (event, filename) => {
  try {
    const dataPath = ensureDataDir();
    const filePath = path.join(dataPath, filename);
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Failed to load state:', error);
  }
  return null;
});

ipcMain.handle('save-state', async (event, filename, state) => {
  try {
    const dataPath = ensureDataDir();
    const filePath = path.join(dataPath, filename);
    fs.writeFileSync(filePath, JSON.stringify(state, null, 2));
    return true;
  } catch (error) {
    console.error('Failed to save state:', error);
    return false;
  }
});
