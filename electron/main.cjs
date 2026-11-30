const path = require('node:path');
const { app, BrowserWindow, ipcMain, Menu, screen } = require('electron');

const INITIAL_WIDTH = 122;
const INITIAL_HEIGHT = 154;

let mainWindow = null;
let dragState = null;

function createWindow() {
  Menu.setApplicationMenu(null);

  const primary = screen.getPrimaryDisplay().workArea;
  const startX = Math.round(primary.x + 12);
  const startY = Math.round(primary.y + primary.height - INITIAL_HEIGHT - 12);

  const iconPath = path.join(
    __dirname,
    '..',
    'assets',
    process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  );

  mainWindow = new BrowserWindow({
    title: 'Stealth Mini Games',
    icon: iconPath,
    x: startX,
    y: startY,
    width: INITIAL_WIDTH,
    height: INITIAL_HEIGHT,
    minWidth: 28,
    minHeight: 28,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.webContents.setAudioMuted(true);

  const devUrl = process.env.STEALTH_DEV_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
    dragState = null;
  });
}

ipcMain.on('stealth:start-drag', (_event, screenX, screenY) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const bounds = mainWindow.getBounds();
  dragState = {
    startScreenX: Number(screenX) || 0,
    startScreenY: Number(screenY) || 0,
    winX: bounds.x,
    winY: bounds.y,
    width: bounds.width,
    height: bounds.height,
  };
});

ipcMain.on('stealth:drag-to', (_event, screenX, screenY) => {
  if (!mainWindow || mainWindow.isDestroyed() || !dragState) return;
  const dx = (Number(screenX) || 0) - dragState.startScreenX;
  const dy = (Number(screenY) || 0) - dragState.startScreenY;
  mainWindow.setBounds({
    x: Math.round(dragState.winX + dx),
    y: Math.round(dragState.winY + dy),
    width: dragState.width,
    height: dragState.height,
  });
});

ipcMain.on('stealth:end-drag', () => {
  dragState = null;
});

ipcMain.on('stealth:set-layout', (_event, payload) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const w = Math.max(28, Math.round(Number(payload?.width) || INITIAL_WIDTH));
  const h = Math.max(28, Math.round(Number(payload?.height) || INITIAL_HEIGHT));
  const anchor = payload?.anchor || 'stay';

  const cur = mainWindow.getBounds();
  const display = screen.getDisplayMatching(cur);
  const wa = display.workArea;

  let targetX = cur.x;
  let targetY = cur.y;

  if (anchor === 'bottom-left') {
    targetX = wa.x + 12;
    targetY = wa.y + wa.height - h - 12;
  } else if (anchor === 'center') {
    targetX = Math.round(wa.x + (wa.width - w) / 2);
    targetY = Math.round(wa.y + (wa.height - h) / 2);
  }

  const clampedX = Math.max(wa.x, Math.min(wa.x + wa.width - w, targetX));
  const clampedY = Math.max(wa.y, Math.min(wa.y + wa.height - h, targetY));

  mainWindow.setResizable(true);
  mainWindow.setBounds({
    x: Math.round(clampedX),
    y: Math.round(clampedY),
    width: w,
    height: h,
  });
  mainWindow.setResizable(false);
});

ipcMain.on('stealth:close', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.close();
  }
  app.quit();
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  if (process.platform === 'win32') {
    app.setAppUserModelId('com.stealth.minigames');
  }

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('window-all-closed', () => {
  app.quit();
});
