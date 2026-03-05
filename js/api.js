/**
 * ODS Chat - API Client
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 */

// API Configuration
const API = {
    baseUrl: 'http://localhost:3000/api',
    token: null,
    username: null,

    // Set API URL from user input
    setBaseUrl(url) {
        if (url) {
            this.baseUrl = url;
            localStorage.setItem('apiUrl', url);
        }
    },

    // Get stored API URL
    getBaseUrl() {
        const stored = localStorage.getItem('apiUrl');
        if (stored) {
            this.baseUrl = stored;
            document.getElementById('apiUrl').value = stored;
        }
        return this.baseUrl;
    },

    // Save token
    setToken(token) {
        this.token = token;
        localStorage.setItem('authToken', token);
    },

    // Get token
    getToken() {
        if (!this.token) {
            this.token = localStorage.getItem('authToken');
        }
        return this.token;
    },

    // Save username
    setUsername(username) {
        this.username = username;
        localStorage.setItem('username', username);
    },

    // Get username
    getUsername() {
        if (!this.username) {
            this.username = localStorage.getItem('username');
        }
        return this.username;
    },

    // Clear session
    clearSession() {
        this.token = null;
        this.username = null;
        localStorage.removeItem('authToken');
        localStorage.removeItem('username');
    },

    // HTTP Request Helper
    async request(endpoint, method = 'GET', data = null) {
        const url = `${this.baseUrl}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json'
        };

        // Add auth token if available
        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const options = {
            method,
            headers
        };

        if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
            options.body = JSON.stringify(data);
        }

        try {
            const response = await fetch(url, options);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Wystąpił błąd');
            }

            return result;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    // Auth endpoints
    auth: {
        // Login
        async login(username, password) {
            const result = await API.request('/auth/login', 'POST', { username, password });
            if (result.token) {
                API.setToken(result.token);
                API.setUsername(result.user.username);
            }
            return result;
        },

        // Register
        async register(username, email, password) {
            const result = await API.request('/auth/register', 'POST', { username, email, password });
            return result;
        },

        // Logout
        logout() {
            API.clearSession();
        },

        // Check if logged in
        async checkAuth() {
            const token = API.getToken();
            if (!token) return false;

            try {
                const result = await API.request('/auth/me', 'GET');
                return result.user;
            } catch (error) {
                API.clearSession();
                return false;
            }
        }
    },

    // Chat endpoints
    chat: {
        // Get messages
        async getMessages(limit = 50, before = null) {
            let endpoint = `/chat/messages?limit=${limit}`;
            if (before) {
                endpoint += `&before=${before}`;
            }
            return await API.request(endpoint, 'GET');
        },

        // Send message
        async sendMessage(text) {
            return await API.request('/chat/messages', 'POST', { text });
        },

        // Get online users
        async getOnlineUsers() {
            return await API.request('/chat/online', 'GET');
        },

        // Join room
        async joinRoom(roomId) {
            return await API.request(`/chat/rooms/${roomId}/join`, 'POST');
        },

        // Leave room
        async leaveRoom(roomId) {
            return await API.request(`/chat/rooms/${roomId}/leave`, 'POST');
        }
    },

    // Server endpoints
    servers: {
        // Get all servers
        async getAll() {
            return await API.request('/servers', 'GET');
        },

        // Create server
        async create(data) {
            return await API.request('/servers', 'POST', data);
        },

        // Get server channels
        async getChannels(serverId) {
            return await API.request(`/servers/${serverId}/channels`, 'GET');
        },

        // Create channel
        async createChannel(serverId, data) {
            return await API.request(`/servers/${serverId}/channels`, 'POST', data);
        },

        // Get server members
        async getMembers(serverId) {
            return await API.request(`/servers/${serverId}/members`, 'GET');
        }
    },

    // User endpoints
    user: {
        // Update settings
        async updateSettings(settings) {
            return await API.request('/user/settings', 'PUT', settings);
        }
    },

    // WebRTC/Signaling
    signaling: {
        async joinCall(channelId, callType) {
            return await API.request('/signaling/join', 'POST', { channelId, callType });
        },

        async leaveCall(callId) {
            return await API.request(`/signaling/${callId}/leave`, 'POST');
        }
    },

    // Friends endpoints
    friends: {
        // Get friends list
        async getFriends() {
            return await API.request('/friends', 'GET');
        },

        // Send friend request
        async sendRequest(username) {
            return await API.request('/friends/request', 'POST', { username });
        },

        // Accept friend request
        async acceptRequest(username) {
            return await API.request('/friends/accept', 'POST', { username });
        },

        // Decline friend request
        async declineRequest(username) {
            return await API.request('/friends/decline', 'POST', { username });
        },

        // Remove friend
        async removeFriend(username) {
            return await API.request(`/friends/${username}`, 'DELETE');
        },

        // Block user
        async blockUser(username) {
            return await API.request('/friends/block', 'POST', { username });
        }
    },

    // Server invitations endpoints
    invitations: {
        // Get pending invitations
        async getPending() {
            return await API.request('/invitations', 'GET');
        },

        // Accept invitation
        async accept(inviteId) {
            return await API.request(`/invitations/${inviteId}/accept`, 'POST');
        },

        // Decline invitation
        async decline(inviteId) {
            return await API.request(`/invitations/${inviteId}/decline`, 'POST');
        }
    },

    // Server invite endpoints
    serverInvite: {
        // Generate invite link
        async generateInvite(serverId) {
            return await API.request(`/servers/${serverId}/invite`, 'POST');
        },

        // Send direct invite to user
        async inviteUser(serverId, toUsername) {
            return await API.request(`/servers/${serverId}/invite-user`, 'POST', { toUsername });
        }
    },

    // Direct Messages endpoints
    dm: {
        // Get DM messages
        async getMessages(username) {
            return await API.request(`/dm/${username}`, 'GET');
        },

        // Send DM message
        async sendMessage(username, text) {
            return await API.request(`/dm/${username}`, 'POST', { text });
        }
    },

    // Voice channel endpoints
    voice: {
        // Get voice channels
        async getChannels(serverId) {
            return await API.request(`/servers/${serverId}/voice`, 'GET');
        },

        // Join voice channel
        async joinChannel(serverId, channelId) {
            return await API.request(`/servers/${serverId}/voice/${channelId}/join`, 'POST');
        },

        // Leave voice channel
        async leaveChannel(serverId, channelId) {
            return await API.request(`/servers/${serverId}/voice/${channelId}/leave`, 'POST');
        }
    }
};

// Initialize API
document.addEventListener('DOMContentLoaded', () => {
    API.getBaseUrl();
});
