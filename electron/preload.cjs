const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronMarketApi', {
  fetchJson: (url) => ipcRenderer.invoke('market:fetch-json', url),
  openTradingView: (symbol) => ipcRenderer.invoke('app:open-tradingview', symbol),
});
