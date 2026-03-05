/**
 * ODS Chat - Desktop Application (TypeScript)
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 * 
 * This is the source TypeScript code for the desktop application.
 * To build, you need to compile with TypeScript and package with Electron.
 */

// ==================== TYPES ====================

interface User {
    username: string;
    email: string;
}

interface Message {
    id: number;
    text: string;
    sender: string;
    createdAt: string;
}

interface AuthResponse {
    message: string;
    token?: string;
    user?: User;
}

interface MessagesResponse {
    messages: Message[];
    total: number;
}

interface OnlineUsersResponse {
    users: string[];
    count: number;
}

// ==================== API CLIENT ====================

class ODSChatAPI {
    private baseUrl: string;
    private token: string | null = null;
    private username: string | null = null;

    constructor(baseUrl: string = 'http://localhost:3000/api') {
        this.baseUrl = baseUrl;
        this.loadStoredAuth();
    }

    private loadStoredAuth(): void {
        this.token = localStorage.getItem('authToken');
        this.username = localStorage.getItem('username');
    }

    private async request<T>(
        endpoint: string, 
        method: string = 'GET', 
        data?: any
    ): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`;
        const headers: HeadersInit = {
            'Content-Type': 'application/json'
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        const options: RequestInit = { method, headers };

        if (data && (method === 'POST' || method === 'PUT')) {
            options.body = JSON.stringify(data);
        }

        const response = await fetch(url, options);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Request failed');
        }

        return result;
    }

    // Auth methods
    async login(username: string, password: string): Promise<AuthResponse> {
        const result = await this.request<AuthResponse>('/auth/login', 'POST', {
 password
        });

        if (result.token) {
            this.token = result.token;
            this.username = result.user?.username || username;
            this.saveAuth();
        }

        return result;
    }

    async register(username: string, email: string, password: string): Promise<AuthResponse> {
        return await this.request<AuthResponse>('/auth/register', 'POST', {
            username,
            email,
            password
        });
    }

    async checkAuth(): Promise<User | null> {
        if (!this.token) return null;

        try {
            const result = await this.request<{ user: User }>('/auth/me');
            return result.user;
        } catch {
            this.logout();
            return null;
        }
    }

    logout(): void {
        this.token = null;
        this.username = null;
        localStorage.removeItem('authToken');
        localStorage.removeItem('username');
    }

    private saveAuth(): void {
        if (this.token) {
            localStorage.setItem('authToken', this.token);
        }
        if (this.username) {
            localStorage.setItem('username', this.username);
        }
    }

    // Chat methods
    async getMessages(limit: number = 50): Promise<MessagesResponse> {
        return await this.request<MessagesResponse>(
            `/chat/messages?limit=${limit}`
        );
    }

    async sendMessage(text: string): Promise<{ message: string; data: Message }> {
        return await this.request('/chat/messages', 'POST', { text });
    }

    async getOnlineUsers(): Promise<OnlineUsersResponse> {
        return await this.request<OnlineUsersResponse>('/chat/online');
    }

    getUsername(): string | null {
        return this.username;
    }

    isAuthenticated(): boolean {
        return this.token !== null;
    }
}

// ==================== DESKTOP APP ====================

class ODSChatDesktop {
    private api: ODSChatAPI;
    private messages: Message[] = [];
    private pollInterval: NodeJS.Timeout | null = null;

    constructor() {
        this.api = new ODSChatAPI();
    }

    async initialize(): Promise<void> {
        console.log('ODS Chat Desktop - Karol Kopec 6 es sp11 Bialystok');
        
        // Check if user is logged in
        const user = await this.api.checkAuth();
        
        if (user) {
            this.showChat(user.username);
            this.startPolling();
        } else {
            this.showLogin();
        }
    }

    private showLogin(): void {
        console.log('Showing login screen...');
        // In a real Electron app, this would show the login window
    }

    private showChat(username: string): void {
        console.log(`Logged in as: ${username}`);
        this.loadMessages();
    }

    private startPolling(): void {
        this.pollInterval = setInterval(() => {
            this.loadMessages();
        }, 3000);
    }

    private stopPolling(): void {
        if (this.pollInterval) {
            clearInterval(this.pollInterval);
            this.pollInterval = null;
        }
    }

    async loadMessages(): Promise<void> {
        try {
            const result = await this.api.getMessages();
            this.messages = result.messages;
            console.log(`Loaded ${result.messages.length} messages`);
        } catch (error) {
            console.error('Failed to load messages:', error);
        }
    }

    async sendMessage(text: string): Promise<void> {
        if (!text.trim()) return;

        try {
            await this.api.sendMessage(text);
            await this.loadMessages();
        } catch (error) {
            console.error('Failed to send message:', error);
        }
    }

    async login(username: string, password: string): Promise<boolean> {
        try {
            await this.api.login(username, password);
            this.showChat(username);
            this.startPolling();
            return true;
        } catch (error) {
            console.error('Login failed:', error);
            return false;
        }
    }

    logout(): void {
        this.stopPolling();
        this.api.logout();
        this.messages = [];
        this.showLogin();
    }
}

// ==================== EXPORTS ====================

export { ODSChatAPI, ODSChatDesktop };
export type { User, Message, AuthResponse, MessagesResponse, OnlineUsersResponse };
