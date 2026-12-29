const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

const getStatePath = () => path.join(app.getPath('userData'), 'fx-quantlab-state.json');

ipcMain.handle('state:load', async () => {
  try {
    const file = getStatePath();
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }
  } catch {
    // ignore read error
  }
  return null;
});

ipcMain.handle('state:save', async (_event, state) => {
  try {
    fs.writeFileSync(getStatePath(), JSON.stringify(state), 'utf8');
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle('market:fetch-json', async (_event, url, options) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: options?.method || 'GET',
      body: options?.body || undefined,
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) FXQuantLab/1.0',
        ...(options?.headers || {}),
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
});

let tvWindow = null;

ipcMain.handle('app:open-tradingview', (_event, symbol) => {
  const tvSymbolMap = {
    'EUR/USD': 'FX:EURUSD',
    'GBP/USD': 'FX:GBPUSD',
    'XAU/USD': 'OANDA:XAUUSD',
  };
  const tvSymbol = symbol.includes(':') ? symbol : (tvSymbolMap[symbol] || 'FX:EURUSD');
  const targetUrl = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(tvSymbol)}`;

  if (tvWindow && !tvWindow.isDestroyed()) {
    tvWindow.loadURL(targetUrl);
    tvWindow.focus();
    return;
  }

  tvWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'TradingView — FX QuantLab',
    backgroundColor: '#0B0E14',
    autoHideMenuBar: true,
    webPreferences: {
      partition: 'persist:tradingview',
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  tvWindow.on('closed', () => {
    tvWindow = null;
  });

  tvWindow.loadURL(targetUrl);
});

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'FX QuantLab — Forex Analiz & Paper Trading',
    backgroundColor: '#0B0E14',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  Menu.setApplicationMenu(null);
  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
