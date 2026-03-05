/**
 * ODS Chat - SystemFile.js
 * File system and cache management for .chat format
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 */

const SystemFile = {
    // Cache storage
    cache: {
        messages: [],
        users: [],
        rooms: [],
        settings: {},
        lastSync: null
    },
    
    // File extensions
    extensions: {
        chat: '.chat',
        cache: '.cache',
        backup: '.backup'
    },

    /**
     * Initialize system file manager
     */
    init() {
        this.loadCache();
        console.log('SystemFile: Inicjalizacja systemu plików');
    },

    /**
     * Load cache from localStorage
     */
    loadCache() {
        try {
            const cached = localStorage.getItem('ods-chat-cache');
            if (cached) {
                this.cache = JSON.parse(cached);
                console.log('SystemFile: Cache załadowany');
            }
        } catch (error) {
            console.error('SystemFile: Błąd ładowania cache:', error);
            this.cache = {
                messages: [],
                users: [],
                rooms: [],
                settings: {},
                lastSync: null
            };
        }
    },

    /**
     * Save cache to localStorage
     */
    saveCache() {
        try {
            this.cache.lastSync = new Date().toISOString();
            localStorage.setItem('ods-chat-cache', JSON.stringify(this.cache));
            console.log('SystemFile: Cache zapisany');
            return true;
        } catch (error) {
            console.error('SystemFile: Błąd zapisywania cache:', error);
            return false;
        }
    },

    /**
     * Export chat data to .chat format
     */
    exportToChatFormat(data) {
        const chatData = {
            version: '1.0.0',
            type: 'ODS-Chat-Export',
            exportedAt: new Date().toISOString(),
            data: data
        };
        
        // Convert to base64 for .chat format
        const jsonString = JSON.stringify(chatData, null, 2);
        const base64 = btoa(unescape(encodeURIComponent(jsonString)));
        
        return base64;
    },

    /**
     * Import chat data from .chat format
     */
    importFromChatFormat(base64String) {
        try {
            const jsonString = decodeURIComponent(escape(atob(base64String)));
            const chatData = JSON.parse(jsonString);
            
            if (chatData.type !== 'ODS-Chat-Export') {
                throw new Error('Nieprawidłowy format pliku .chat');
            }
            
            return chatData;
        } catch (error) {
            console.error('SystemFile: Błąd importowania pliku .chat:', error);
            return null;
        }
    },

    /**
     * Save messages to cache
     */
    saveMessages(messages) {
        this.cache.messages = messages;
        return this.saveCache();
    },

    /**
     * Get cached messages
     */
    getCachedMessages() {
        return this.cache.messages;
    },

    /**
     * Add message to cache
     */
    addMessageToCache(message) {
        // Keep only last 500 messages in cache
        if (this.cache.messages.length >= 500) {
            this.cache.messages.shift();
        }
        this.cache.messages.push(message);
        return this.saveCache();
    },

    /**
     * Save users to cache
     */
    saveUsers(users) {
        this.cache.users = users;
        return this.saveCache();
    },

    /**
     * Get cached users
     */
    getCachedUsers() {
        return this.cache.users;
    },

    /**
     * Save rooms to cache
     */
    saveRooms(rooms) {
        this.cache.rooms = rooms;
        return this.saveCache();
    },

    /**
     * Get cached rooms
     */
    getCachedRooms() {
        return this.cache.rooms;
    },

    /**
     * Save settings to cache
     */
    saveSettings(settings) {
        this.cache.settings = { ...this.cache.settings, ...settings };
        return this.saveCache();
    },

    /**
     * Get settings
     */
    getSettings() {
        return this.cache.settings;
    },

    /**
     * Get setting value
     */
    getSetting(key, defaultValue = null) {
        return this.cache.settings[key] || defaultValue;
    },

    /**
     * Set setting value
     */
    setSetting(key, value) {
        this.cache.settings[key] = value;
        return this.saveCache();
    },

    /**
     * Clear all cache
     */
    clearCache() {
        this.cache = {
            messages: [],
            users: [],
            rooms: [],
            settings: {},
            lastSync: null
        };
        return this.saveCache();
    },

    /**
     * Create backup of cache
     */
    createBackup() {
        const backup = {
            ...this.cache,
            backupCreatedAt: new Date().toISOString()
        };
        localStorage.setItem('ods-chat-cache-backup', JSON.stringify(backup));
        return true;
    },

    /**
     * Restore from backup
     */
    restoreFromBackup() {
        try {
            const backup = localStorage.getItem('ods-chat-cache-backup');
            if (backup) {
                this.cache = JSON.parse(backup);
                this.saveCache();
                return true;
            }
            return false;
        } catch (error) {
            console.error('SystemFile: Błąd przywracania z backupu:', error);
            return false;
        }
    },

    /**
     * Get cache size
     */
    getCacheSize() {
        const json = JSON.stringify(this.cache);
        return {
            bytes: new Blob([json]).size,
            kb: (new Blob([json]).size / 1024).toFixed(2),
            mb: (new Blob([json]).size / (1024 * 1024)).toFixed(2)
        };
    },

    /**
     * Download .chat file
     */
    downloadChatFile(data, filename = 'chat-export.chat') {
        const chatData = this.exportToChatFormat(data);
        
        const blob = new Blob([chatData], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    /**
     * Upload .chat file
     */
    async uploadChatFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const result = this.importFromChatFormat(e.target.result);
                if (result) {
                    resolve(result);
                } else {
                    reject(new Error('Nieprawidłowy format pliku .chat'));
                }
            };
            reader.onerror = () => reject(new Error('Błąd odczytu pliku'));
            reader.readAsText(file);
        });
    },

    /**
     * Check if cache is stale (older than 24 hours)
     */
    isCacheStale() {
        if (!this.cache.lastSync) return true;
        
        const lastSync = new Date(this.cache.lastSync);
        const now = new Date();
        const diffHours = (now - lastSync) / (1000 * 60 * 60);
        
        return diffHours > 24;
    },

    /**
     * Get last sync time
     */
    getLastSyncTime() {
        return this.cache.lastSync;
    }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    SystemFile.init();
});

// Export for use in other modules
window.SystemFile = SystemFile;
