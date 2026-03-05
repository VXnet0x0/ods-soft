/**
 * ODS Chat - Chat Client
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 */

// Chat State
const Chat = {
    messages: [],
    isConnected: false,
    reconnectAttempts: 0,
    maxReconnectAttempts: 5,
    reconnectDelay: 3000,
    pollInterval: null,

    // Initialize chat
    async init() {
        // Check if user is already logged in
        const user = await API.auth.checkAuth();
        if (user) {
            this.showChat(user.username);
        } else {
            this.showLogin();
        }

        // Setup event listeners
        this.setupEventListeners();
    },

    // Setup event listeners
    setupEventListeners() {
        // Login form
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Register form
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        }

        // Message input
        const messageInput = document.getElementById('messageInput');
        if (messageInput) {
            messageInput.addEventListener('input', () => this.handleTyping());
        }
    },

    // Handle login
    async handleLogin(e) {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const apiUrl = document.getElementById('apiUrl').value;

        const errorDiv = document.getElementById('loginError');
        errorDiv.textContent = '';

        try {
            API.setBaseUrl(apiUrl);
            await API.auth.login(username, password);
            this.showChat(username);
        } catch (error) {
            errorDiv.textContent = error.message || 'Błąd logowania';
        }
    },

    // Handle register
    async handleRegister(e) {
        e.preventDefault();
        const username = document.getElementById('regUsername').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        const confirmPassword = document.getElementById('regConfirmPassword').value;

        const errorDiv = document.getElementById('registerError');
        errorDiv.textContent = '';

        if (password !== confirmPassword) {
            errorDiv.textContent = 'Hasła nie są identyczne';
            return;
        }

        try {
            await API.auth.register(username, email, password);
            alert('Rejestracja zakończona pomyślnie! Możesz się teraz zalogować.');
            this.showLogin();
        } catch (error) {
            errorDiv.textContent = error.message || 'Błąd rejestracji';
        }
    },

    // Show login panel
    showLogin() {
        document.getElementById('loginPanel').classList.remove('hidden');
        document.getElementById('registerPanel').classList.add('hidden');
        document.getElementById('chatPanel').classList.add('hidden');
    },

    // Show register panel
    showRegister() {
        document.getElementById('loginPanel').classList.add('hidden');
        document.getElementById('registerPanel').classList.remove('hidden');
        document.getElementById('chatPanel').classList.add('hidden');
    },

    // Show chat panel
    showChat(username) {
        document.getElementById('loginPanel').classList.add('hidden');
        document.getElementById('registerPanel').classList.add('hidden');
        document.getElementById('chatPanel').classList.remove('hidden');
        document.getElementById('loggedUser').textContent = username;

        // Start polling for messages
        this.connect();
    },

    // Connect to chat
    connect() {
        this.updateConnectionStatus('Łączenie...', false);
        
        // Start polling for messages
        this.loadMessages();
        this.pollInterval = setInterval(() => this.loadMessages(), 3000);
        
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.updateConnectionStatus('Połączono', true);
    },

    // Disconnect from chat
    disconnect() {
        if (this.pollInterval) {
            clearInterval(this.pollInterval);
            this.pollInterval = null;
        }
        this.isConnected = false;
        this.updateConnectionStatus('Rozłączono', false);
    },

    // Update connection status
    updateConnectionStatus(text, isOnline) {
        const statusElement = document.getElementById('connectionStatus');
        if (statusElement) {
            statusElement.textContent = text;
            statusElement.className = isOnline ? 'online' : 'offline';
        }
    },

    // Load messages
    async loadMessages() {
        try {
            const result = await API.chat.getMessages(50);
            if (result.messages) {
                this.updateMessages(result.messages);
            }
        } catch (error) {
            console.error('Błąd ładowania wiadomości:', error);
            if (error.message.includes('401') || error.message.includes('unauthorized')) {
                this.disconnect();
                this.logout();
            }
        }
    },

    // Update messages in UI
    updateMessages(messages) {
        const messagesContainer = document.getElementById('chatMessages');
        if (!messagesContainer) return;

        // Check if messages are new
        const lastMessageId = this.messages.length > 0 ? this.messages[this.messages.length - 1].id : null;
        const newMessages = messages.filter(m => !this.messages.some(existing => existing.id === m.id));

        if (newMessages.length > 0) {
            newMessages.forEach(message => {
                this.addMessage(message);
            });
            this.messages = messages;
            
            // Scroll to bottom
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
    },

    // Add single message to UI
    addMessage(message) {
        const messagesContainer = document.getElementById('chatMessages');
        if (!messagesContainer) return;

        const currentUsername = API.getUsername();
        const isSent = message.sender === currentUsername;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isSent ? 'sent' : 'received'}`;
        
        const time = new Date(message.createdAt).toLocaleTimeString('pl-PL', {
            hour: '2-digit',
            minute: '2-digit'
        });

        messageDiv.innerHTML = `
            ${!isSent ? `<div class="username">${message.sender}</div>` : ''}
            <div class="text">${this.escapeHtml(message.text)}</div>
            <span class="timestamp">${time}</span>
        `;

        messagesContainer.appendChild(messageDiv);
    },

    // Send message
    async sendMessage() {
        const input = document.getElementById('messageInput');
        const text = input.value.trim();

        if (!text) return;

        try {
            await API.chat.sendMessage(text);
            input.value = '';
        } catch (error) {
            console.error('Błąd wysyłania wiadomości:', error);
            alert('Nie udało się wysłać wiadomości');
        }
    },

    // Handle typing
    handleTyping() {
        // Could implement typing indicator here
    },

    // Handle Enter key
    handleEnter(e) {
        if (e.key === 'Enter') {
            this.sendMessage();
        }
    },

    // Logout
    logout() {
        this.disconnect();
        API.auth.logout();
        this.messages = [];
        
        // Clear chat messages
        const messagesContainer = document.getElementById('chatMessages');
        if (messagesContainer) {
            messagesContainer.innerHTML = `
                <div class="message system">
                    <p>Witaj w ODS Chat! Możesz teraz rozmawiać.</p>
                    <span class="timestamp">System</span>
                </div>
            `;
        }

        this.showLogin();
    },

    // Escape HTML to prevent XSS
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    // Show download modal
    showDownloadModal() {
        document.getElementById('downloadModal').classList.remove('hidden');
    },

    // Close download modal
    closeDownloadModal() {
        document.getElementById('downloadModal').classList.add('hidden');
    }
};

// Initialize chat when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    Chat.init();
});
