/**
 * ODS Chat - Electron Main Process
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 */

const { app, BrowserWindow, ipcMain, Notification } = require('electron');
const path = require('path');

// Enable logging
console.log('ODS Chat Desktop - Starting...');
console.log('Stworzone przez Karol Kopec 6 es sp11 Bialystok');

let mainWindow = null;

// API Configuration
const API_BASE_URL = process.env.API_URL || 'http://localhost:3000/api';

// Create the main window
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 480,
        height: 700,
        minWidth: 400,
        minHeight: 500,
        title: 'ODS Chat',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        icon: path.join(__dirname, 'assets', 'icon.png')
    });

    // Load the app
    mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));

    // Open DevTools in development
    if (process.env.NODE_ENV === 'development') {
        mainWindow.webContents.openDevTools();
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    console.log('Main window created');
}

// App ready
app.whenReady().then(() => {
    console.log('App ready');
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// Quit when all windows are closed
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Handle IPC messages from renderer
ipcMain.handle('api-request', async (event, { endpoint, method, data }) => {
    const url = `${API_BASE_URL}${endpoint}`;
    
    try {
        const token = await getStoredToken();
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const options = { method, headers };
        
        if (data) {
            options.body = JSON.stringify(data);
        }

        const response = await fetch(url, options);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'API request failed');
        }

        return result;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
});

// Store token
let authToken = null;

async function getStoredToken() {
    return authToken;
}

ipcMain.handle('set-token', async (event, token) => {
    authToken = token;
});

ipcMain.handle('clear-token', async () => {
    authToken = null;
});

// Show notification
ipcMain.handle('show-notification', async (event, { title, body }) => {
    if (Notification.isSupported()) {
        const notification = new Notification({
            title: title,
            body: body,
            icon: path.join(__dirname, 'assets', 'icon.png')
        });
        notification.show();
    }
});

// Get app version
ipcMain.handle('get-app-version', () => {
    return app.getVersion();
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

console.log('Electron main process loaded');
