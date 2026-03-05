/**
 * ODS Chat - Electron API Bridge
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 * 
 * This file provides a bridge between the web app and Electron
 */

(function() {
    'use strict';

    // Check if running in Electron
    const isElectron = window.electronAPI && window.electronAPI.isElectron;

    if (isElectron) {
        console.log('ODS Chat - Running in Electron');
        console.log('Karol Kopec 6 es sp11 Bialystok');

        // Override the API methods to use Electron IPC
        const originalFetch = window.fetch;

        // Add Electron-specific functionality
        window.electronAPI = window.electronAPI || {};

        // Show desktop notification
        window.showDesktopNotification = function(title, body) {
            if (window.electronAPI.showNotification) {
                window.electronAPI.showNotification(title, body);
            }
        };

        // Get app version
        window.getAppVersion = async function() {
            if (window.electronAPI.getAppVersion) {
                return await window.electronAPI.getAppVersion();
            }
            return '1.0.0';
        };

        // Platform detection
        window.platform = window.electronAPI.platform || 'win32';
    } else {
        console.log('ODS Chat - Running in browser');
    }

    // Export for use in other scripts
    window.ODSChatPlatform = {
        isElectron: isElectron,
        platform: isElectron ? window.electronAPI.platform : 'browser',
        version: '1.0.0',
        author: 'Karol Kopec 6 es sp11 Bialystok'
    };

})();
