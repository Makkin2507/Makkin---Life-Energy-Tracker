const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  loadState: (filename) => ipcRenderer.invoke('load-state', filename),
  saveState: (filename, state) => ipcRenderer.invoke('save-state', filename, state),
});
