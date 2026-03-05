/**
 * ODS Chat - Electron Preload Script
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 */

const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
    // API requests
    apiRequest: (endpoint, method, data) => {
        return ipcRenderer.invoke('api-request', { endpoint, method, data });
    },

    // Token management
    setToken: (token) => ipcRenderer.invoke('set-token', token),
    clearToken: () => ipcRenderer.invoke('clear-token'),

    // Notifications
    showNotification: (title, body) => {
        return ipcRenderer.invoke('show-notification', { title, body });
    },

    // App info
    getAppVersion: () => ipcRenderer.invoke('get-app-version'),

    // Platform info
    platform: process.platform,
    isElectron: true
});

console.log('Preload script loaded - Karol Kopec 6 es sp11 Bialystok');
