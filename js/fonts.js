/**
 * ODS Chat - Custom Fonts and Styles System
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 */

const FontSystem = {
    // Available fonts
    fonts: {
        system: [
            { name: 'Segoe UI', category: 'system', weight: ['400', '600', '700'] },
            { name: 'Arial', category: 'system', weight: ['400', '700'] },
            { name: 'Tahoma', category: 'system', weight: ['400', '700'] },
            { name: 'Verdana', category: 'system', weight: ['400', '700'] },
            { name: 'Georgia', category: 'system', weight: ['400', '700'] },
            { name: 'Times New Roman', category: 'system', weight: ['400', '700'] },
            { name: 'Courier New', category: 'system', weight: ['400', '700'] },
            { name: 'Comic Sans MS', category: 'system', weight: ['400', '700'] },
            { name: 'Impact', category: 'system', weight: ['400'] },
            { name: 'Trebuchet MS', category: 'system', weight: ['400', '700'] }
        ],
        google: [
            { name: 'Roboto', url: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap', category: 'google' },
            { name: 'Open Sans', url: 'https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&display=swap', category: 'google' },
            { name: 'Lato', url: 'https://fonts.googleapis.com/css2?family=Lato:wght@400;700&display=swap', category: 'google' },
            { name: 'Montserrat', url: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap', category: 'google' },
            { name: 'Poppins', url: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap', category: 'google' },
            { name: 'Inter', url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap', category: 'google' },
            { name: 'Nunito', url: 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700&display=swap', category: 'google' },
            { name: 'Raleway', url: 'https://fonts.googleapis.com/css2?family=Raleway:wght@400;500;600;700&display=swap', category: 'google' },
            { name: 'Ubuntu', url: 'https://fonts.googleapis.com/css2?family=Ubuntu:wght@400;500;700&display=swap', category: 'google' },
            { name: 'Fira Code', url: 'https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500&display=swap', category: 'google' }
        ],
        custom: []
    },

    // Current settings
    currentSettings: {
        fontFamily: 'Segoe UI, Arial, sans-serif',
        fontSize: '14px',
        lineHeight: '1.5',
        fontWeight: '400',
        headingFont: 'Segoe UI, Arial, sans-serif',
        messageFont: 'Segoe UI, Arial, sans-serif',
        codeFont: 'Fira Code, Courier New, monospace'
    },

    // Loaded Google fonts
    loadedGoogleFonts: new Set(),

    /**
     * Initialize font system
     */
    init() {
        this.loadSettings();
        console.log('FontSystem: Zainicjalizowany');
    },

    /**
     * Load settings from localStorage
     */
    loadSettings() {
        try {
            const saved = localStorage.getItem('ods-chat-fonts');
            if (saved) {
                this.currentSettings = { ...this.currentSettings, ...JSON.parse(saved) };
            }
        } catch (error) {
            console.error('FontSystem: Błąd ładowania ustawień:', error);
        }
        this.applySettings();
    },

    /**
     * Save settings to localStorage
     */
    saveSettings() {
        try {
            localStorage.setItem('ods-chat-fonts', JSON.stringify(this.currentSettings));
            console.log('FontSystem: Ustawienia zapisane');
        } catch (error) {
            console.error('FontSystem: Błąd zapisywania ustawień:', error);
        }
    },

    /**
     * Apply current settings
     */
    applySettings() {
        const root = document.documentElement;
        
        root.style.setProperty('--font-family', this.currentSettings.fontFamily);
        root.style.setProperty('--font-size', this.currentSettings.fontSize);
        root.style.setProperty('--line-height', this.currentSettings.lineHeight);
        root.style.setProperty('--font-weight', this.currentSettings.fontWeight);
        root.style.setProperty('--heading-font', this.currentSettings.headingFont);
        root.style.setProperty('--message-font', this.currentSettings.messageFont);
        root.style.setProperty('--code-font', this.currentSettings.codeFont);
    },

    /**
     * Set font family
     */
    setFontFamily(family) {
        this.currentSettings.fontFamily = family;
        this.saveSettings();
        this.applySettings();
    },

    /**
     * Set font size
     */
    setFontSize(size) {
        this.currentSettings.fontSize = size;
        this.saveSettings();
        this.applySettings();
    },

    /**
     * Set line height
     */
    setLineHeight(height) {
        this.currentSettings.lineHeight = height;
        this.saveSettings();
        this.applySettings();
    },

    /**
     * Load Google Font
     */
    loadGoogleFont(fontName) {
        if (this.loadedGoogleFonts.has(fontName)) {
            return Promise.resolve();
        }

        const font = this.fonts.google.find(f => f.name === fontName);
        if (!font) {
            return Promise.reject(new Error('Czcionka nie znaleziona: ' + fontName));
        }

        return new Promise((resolve, reject) => {
            const link = document.createElement('link');
            link.href = font.url;
            link.rel = 'stylesheet';
            
            link.onload = () => {
                this.loadedGoogleFonts.add(fontName);
                console.log('FontSystem: Załadowano czcionkę Google:', fontName);
                resolve();
            };
            
            link.onerror = () => {
                console.error('FontSystem: Błąd ładowania czcionki:', fontName);
                reject(new Error('Nie można załadować czcionki: ' + fontName));
            };
            
            document.head.appendChild(link);
        });
    },

    /**
     * Get all available fonts
     */
    getAllFonts() {
        return {
            system: this.fonts.system,
            google: this.fonts.google,
            custom: this.fonts.custom
        };
    },

    /**
     * Get current settings
     */
    getSettings() {
        return { ...this.currentSettings };
    },

    /**
     * Add custom font
     */
    addCustomFont(fontConfig) {
        this.fonts.custom.push({
            name: fontConfig.name,
            url: fontConfig.url,
            category: 'custom',
            weight: fontConfig.weight || ['400']
        });
        
        if (fontConfig.url) {
            this.loadCustomFont(fontConfig.name, fontConfig.url);
        }
    },

    /**
     * Load custom font
     */
    loadCustomFont(name, url) {
        return new Promise((resolve, reject) => {
            const link = document.createElement('link');
            link.href = url;
            link.rel = 'stylesheet';
            
            link.onload = () => {
                console.log('FontSystem: Załadowano niestandardową czcionkę:', name);
                resolve();
            };
            
            link.onerror = () => {
                reject(new Error('Nie można załadować czcionki: ' + name));
            };
            
            document.head.appendChild(link);
        });
    },

    /**
     * Reset to defaults
     */
    resetToDefaults() {
        this.currentSettings = {
            fontFamily: 'Segoe UI, Arial, sans-serif',
            fontSize: '14px',
            lineHeight: '1.5',
            fontWeight: '400',
            headingFont: 'Segoe UI, Arial, sans-serif',
            messageFont: 'Segoe UI, Arial, sans-serif',
            codeFont: 'Fira Code, Courier New, monospace'
        };
        this.saveSettings();
        this.applySettings();
    },

    /**
     * Export settings
     */
    exportSettings() {
        return JSON.stringify(this.currentSettings, null, 2);
    },

    /**
     * Import settings
     */
    importSettings(jsonString) {
        try {
            const settings = JSON.parse(jsonString);
            this.currentSettings = { ...this.currentSettings, ...settings };
            this.saveSettings();
            this.applySettings();
            return true;
        } catch (error) {
            console.error('FontSystem: Błąd importu ustawień:', error);
            return false;
        }
    }
};

// Style System
const StyleSystem = {
    // Theme presets
    themes: {
        dark: {
            name: 'Ciemny',
            colors: {
                '--bg-primary': '#1e1e2e',
                '--bg-secondary': '#282840',
                '--bg-tertiary': '#313147',
                '--text-primary': '#cdd6f4',
                '--text-secondary': '#a6adc8',
                '--accent': '#89b4fa',
                '--accent-hover': '#b4befe',
                '--border': '#45475a',
                '--success': '#a6e3a1',
                '--error': '#f38ba8',
                '--warning': '#f9e2af'
            }
        },
        light: {
            name: 'Jasny',
            colors: {
                '--bg-primary': '#eff1f5',
                '--bg-secondary': '#e6e9ef',
                '--bg-tertiary': '#dce0e8',
                '--text-primary': '#4c4f69',
                '--text-secondary': '#6c6f85',
                '--accent': '#1e66f5',
                '--accent-hover': '#7287fd',
                '--border': '#ccd0da',
                '--success': '#40a02b',
                '--error': '#d20f39',
                '--warning': '#df8e1d'
            }
        },
        colorful: {
            name: 'Kolorowy',
            colors: {
                '--bg-primary': '#1a1b26',
                '--bg-secondary': '#24283b',
                '--bg-tertiary': '#414868',
                '--text-primary': '#c0caf5',
                '--text-secondary': '#a9b1d6',
                '--accent': '#7aa2f7',
                '--accent-hover': '#bb9af7',
                '--border': '#414868',
                '--success': '#9ece6a',
                '--error': '#f7768e',
                '--warning': '#e0af68'
            }
        },
        minimal: {
            name: 'Minimalistyczny',
            colors: {
                '--bg-primary': '#ffffff',
                '--bg-secondary': '#f8f9fa',
                '--bg-tertiary': '#e9ecef',
                '--text-primary': '#212529',
                '--text-secondary': '#6c757d',
                '--accent': '#0d6efd',
                '--accent-hover': '#0b5ed7',
                '--border': '#dee2e6',
                '--success': '#198754',
                '--error': '#dc3545',
                '--warning': '#ffc107'
            }
        },
        discord: {
            name: 'Discord',
            colors: {
                '--bg-primary': '#313338',
                '--bg-secondary': '#2b2d31',
                '--bg-tertiary': '#1e1f22',
                '--text-primary': '#f2f3f5',
                '--text-secondary': '#b5bac1',
                '--accent': '#5865f2',
                '--accent-hover': '#4752c4',
                '--border': '#3f4147',
                '--success': '#23a559',
                '--error': '#da373c',
                '--warning': '#f0b232'
            }
        },
        monokai: {
            name: 'Monokai',
            colors: {
                '--bg-primary': '#272822',
                '--bg-secondary': '#3e3d32',
                '--bg-tertiary': '#49483e',
                '--text-primary': '#f8f8f2',
                '--text-secondary': '#a59f85',
                '--accent': '#66d9ef',
                '--accent-hover': '#ae81ff',
                '--border': '#49483e',
                '--success': '#a6e22e',
                '--error': '#f92672',
                '--warning': '#e6db74'
            }
        }
    },

    // Current theme
    currentTheme: 'dark',

    /**
     * Initialize style system
     */
    init() {
        this.loadTheme();
        console.log('StyleSystem: Zainicjalizowany');
    },

    /**
     * Load theme from localStorage
     */
    loadTheme() {
        try {
            const saved = localStorage.getItem('ods-chat-theme');
            if (saved && this.themes[saved]) {
                this.currentTheme = saved;
            }
        } catch (error) {
            console.error('StyleSystem: Błąd ładowania motywu:', error);
        }
        this.applyTheme(this.currentTheme);
    },

    /**
     * Apply theme
     */
    applyTheme(themeName) {
        const theme = this.themes[themeName];
        if (!theme) {
            console.error('StyleSystem: Motyw nie znaleziony:', themeName);
            return;
        }

        const root = document.documentElement;
        
        Object.entries(theme.colors).forEach(([key, value]) => {
            root.style.setProperty(key, value);
        });

        this.currentTheme = themeName;
        
        try {
            localStorage.setItem('ods-chat-theme', themeName);
        } catch (error) {
            console.error('StyleSystem: Błąd zapisywania motywu:', error);
        }
    },

    /**
     * Set theme
     */
    setTheme(themeName) {
        this.applyTheme(themeName);
    },

    /**
     * Get current theme
     */
    getTheme() {
        return this.currentTheme;
    },

    /**
     * Get all themes
     */
    getThemes() {
        return Object.entries(this.themes).map(([key, value]) => ({
            id: key,
            name: value.name,
            colors: value.colors
        }));
    },

    /**
     * Create custom theme
     */
    createCustomTheme(name, colors) {
        this.themes[name.toLowerCase().replace(/\s+/g, '-')] = {
            name: name,
            colors: colors
        };
    },

    /**
     * Reset to default theme
     */
    resetTheme() {
        this.applyTheme('dark');
    }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    FontSystem.init();
    StyleSystem.init();
});

// Export for use in other modules
window.FontSystem = FontSystem;
window.StyleSystem = StyleSystem;
