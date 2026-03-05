/**
 * ODS Chat - DLL Update System
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 */

const UpdateSystem = {
    // Update configuration
    config: {
        updateUrl: 'https://vxnet0x0.github.io/ods-soft/updates/',
        checkInterval: 300000, // 5 minutes
        currentVersion: '2.0.0',
        dllFiles: [
            'chat.dll',
            'core.dll',
            'ui.dll',
            'network.dll',
            'crypto.dll'
        ]
    },

    // Update state
    state: {
        isChecking: false,
        isUpdating: false,
        downloadProgress: 0,
        currentFile: '',
        lastCheck: null,
        availableUpdate: null,
        updateHistory: []
    },

    /**
     * Initialize update system
     */
    init() {
        this.loadUpdateHistory();
        console.log('UpdateSystem: Zainicjalizowany (wersja ' + this.config.currentVersion + ')');
        
        // Auto check for updates
        setInterval(() => this.checkForUpdates(), this.config.checkInterval);
    },

    /**
     * Check for updates
     */
    async checkForUpdates() {
        if (this.state.isChecking) return;
        
        this.state.isChecking = true;
        console.log('UpdateSystem: Sprawdzanie aktualizacji...');
        
        try {
            // Simulate update check (in production, this would fetch from server)
            const updateInfo = await this.fetchUpdateInfo();
            
            if (updateInfo && this.isNewerVersion(updateInfo.version)) {
                this.state.availableUpdate = updateInfo;
                console.log('UpdateSystem: Dostępna aktualizacja:', updateInfo.version);
                this.onUpdateAvailable(updateInfo);
            } else {
                console.log('UpdateSystem: Aplikacja jest aktualna');
                this.onUpToDate();
            }
            
            this.state.lastCheck = new Date().toISOString();
        } catch (error) {
            console.error('UpdateSystem: Błąd sprawdzania aktualizacji:', error);
            this.onUpdateError(error);
        } finally {
            this.state.isChecking = false;
        }
    },

    /**
     * Fetch update info from server
     */
    async fetchUpdateInfo() {
        // Simulate API call - in production, fetch from actual server
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({
                    version: '2.0.1',
                    releaseDate: '2024-01-15',
                    changes: [
                        'Poprawiono stabilność połączeń wideo',
                        'Dodano nowe emotikony',
                        'Poprawiono wydajność',
                        'Dodano wsparcie dla nowych języków'
                    ],
                    required: false,
                    size: '15MB'
                });
            }, 1000);
        });
    },

    /**
     * Check if version is newer
     */
    isNewerVersion(newVersion) {
        const current = this.config.currentVersion.split('.').map(Number);
        const newer = newVersion.split('.').map(Number);
        
        for (let i = 0; i < current.length; i++) {
            if (newer[i] > current[i]) return true;
            if (newer[i] < current[i]) return false;
        }
        
        return false;
    },

    /**
     * Start update process
     */
    async startUpdate() {
        if (!this.state.availableUpdate) {
            throw new Error('Brak dostępnej aktualizacji');
        }
        
        if (this.state.isUpdating) {
            throw new Error('Aktualizacja już trwa');
        }
        
        this.state.isUpdating = true;
        this.state.downloadProgress = 0;
        
        console.log('UpdateSystem: Rozpoczynanie aktualizacji do wersji', 
                    this.state.availableUpdate.version);
        
        try {
            // Download and apply each DLL file
            for (const dllFile of this.config.dllFiles) {
                this.state.currentFile = dllFile;
                await this.downloadAndApplyDLL(dllFile);
                this.state.downloadProgress = 
                    (this.config.dllFiles.indexOf(dllFile) + 1) / this.config.dllFiles.length * 100;
                
                this.onDownloadProgress(this.state.downloadProgress);
            }
            
            // Update complete
            this.config.currentVersion = this.state.availableUpdate.version;
            this.saveCurrentVersion();
            
            // Add to history
            this.addToHistory({
                version: this.state.availableUpdate.version,
                date: new Date().toISOString(),
                status: 'success'
            });
            
            this.onUpdateComplete();
            console.log('UpdateSystem: Aktualizacja zakończona pomyślnie');
            
        } catch (error) {
            console.error('UpdateSystem: Błąd aktualizacji:', error);
            
            // Add failed update to history
            this.addToHistory({
                version: this.state.availableUpdate?.version || 'unknown',
                date: new Date().toISOString(),
                status: 'failed',
                error: error.message
            });
            
            this.onUpdateError(error);
            throw error;
        } finally {
            this.state.isUpdating = false;
            this.state.currentFile = '';
        }
    },

    /**
     * Download and apply single DLL
     */
    async downloadAndApplyDLL(dllName) {
        console.log('UpdateSystem: Pobieranie', dllName);
        
        // Simulate download
        await new Promise((resolve) => {
            setTimeout(resolve, 500 + Math.random() * 500);
        });
        
        // In production, this would:
        // 1. Download DLL from server
        // 2. Verify checksum
        // 3. Backup old DLL
        // 4. Replace with new DLL
        // 5. Register DLL
        
        console.log('UpdateSystem: Zastosowano', dllName);
    },

    /**
     * Rollback update
     */
    async rollbackUpdate() {
        console.log('UpdateSystem: Przywracanie poprzedniej wersji...');
        
        // In production, this would restore from backup
        await new Promise((resolve) => setTimeout(resolve, 1000));
        
        this.addToHistory({
            version: this.config.currentVersion,
            date: new Date().toISOString(),
            status: 'rollback'
        });
        
        console.log('UpdateSystem: Przywracanie zakończone');
    },

    /**
     * Get update status
     */
    getStatus() {
        return {
            currentVersion: this.config.currentVersion,
            isChecking: this.state.isChecking,
            isUpdating: this.state.isUpdating,
            downloadProgress: this.state.downloadProgress,
            currentFile: this.state.currentFile,
            lastCheck: this.state.lastCheck,
            availableUpdate: this.state.availableUpdate,
            updateHistory: this.state.updateHistory
        };
    },

    /**
     * Save current version
     */
    saveCurrentVersion() {
        try {
            localStorage.setItem('ods-chat-version', this.config.currentVersion);
            localStorage.setItem('ods-chat-last-update', new Date().toISOString());
        } catch (error) {
            console.error('UpdateSystem: Błąd zapisywania wersji:', error);
        }
    },

    /**
     * Load update history
     */
    loadUpdateHistory() {
        try {
            const history = localStorage.getItem('ods-chat-update-history');
            if (history) {
                this.state.updateHistory = JSON.parse(history);
            }
            
            const version = localStorage.getItem('ods-chat-version');
            if (version) {
                this.config.currentVersion = version;
            }
        } catch (error) {
            console.error('UpdateSystem: Błąd ładowania historii:', error);
            this.state.updateHistory = [];
        }
    },

    /**
     * Add to history
     */
    addToHistory(entry) {
        this.state.updateHistory.unshift(entry);
        
        // Keep only last 10 entries
        if (this.state.updateHistory.length > 10) {
            this.state.updateHistory = this.state.updateHistory.slice(0, 10);
        }
        
        try {
            localStorage.setItem('ods-chat-update-history', 
                                 JSON.stringify(this.state.updateHistory));
        } catch (error) {
            console.error('UpdateSystem: Błąd zapisywania historii:', error);
        }
    },

    /**
     * Check if DLL is registered
     */
    async checkDLLRegistered(dllName) {
        // In production, this would check Windows registry
        console.log('UpdateSystem: Sprawdzanie rejestracji', dllName);
        return true;
    },

    /**
     * Register DLL
     */
    async registerDLL(dllPath) {
        // In production, this would use regsvr32 or similar
        console.log('UpdateSystem: Rejestrowanie DLL:', dllPath);
        return true;
    },

    /**
     * Unregister DLL
     */
    async unregisterDLL(dllPath) {
        // In production, this would unregister DLL
        console.log('UpdateSystem: Wyrejestrowywanie DLL:', dllPath);
        return true;
    },

    // Event handlers (can be overridden)
    onUpdateAvailable(updateInfo) {
        console.log('Update available:', updateInfo);
    },

    onUpToDate() {
        console.log('Application is up to date');
    },

    onDownloadProgress(progress) {
        console.log('Download progress:', progress + '%');
    },

    onUpdateComplete() {
        console.log('Update completed');
    },

    onUpdateError(error) {
        console.error('Update error:', error);
    }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    UpdateSystem.init();
});

// Export for use in other modules
window.UpdateSystem = UpdateSystem;
