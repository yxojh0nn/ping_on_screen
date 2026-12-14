const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  on: (cb) => ipcRenderer.on('msg', (_, m) => cb(m)),
  done: () => ipcRenderer.send('done'),
});
