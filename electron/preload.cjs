const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronMarketApi', {
  fetchJson: (url, options) => ipcRenderer.invoke('market:fetch-json', url, options),
  openTradingView: (symbol) => ipcRenderer.invoke('app:open-tradingview', symbol),
  loadState: () => ipcRenderer.invoke('state:load'),
  saveState: (state) => ipcRenderer.invoke('state:save', state),
});
