const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('stealthDesktop', {
  isDesktop: true,
  startDrag: (screenX, screenY) => {
    ipcRenderer.send('stealth:start-drag', screenX, screenY);
  },
  dragTo: (screenX, screenY) => {
    ipcRenderer.send('stealth:drag-to', screenX, screenY);
  },
  endDrag: () => {
    ipcRenderer.send('stealth:end-drag');
  },
  setLayout: (width, height, anchor = 'stay') => {
    ipcRenderer.send('stealth:set-layout', { width, height, anchor });
  },
  close: () => {
    ipcRenderer.send('stealth:close');
  },
});
