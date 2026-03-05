/**
 * ODS Chat - API Server
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 * Wersja 2.0 - z serwerami, pokojami i WebRTC
 */

const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'ods-chat-secret-key-2024-karol-kopec';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory database
const users = new Map();
const messages = new Map(); // serverId -> messages[]
const servers = new Map(); // serverId -> server data
const rooms = new Map(); // roomId -> room data
const onlineUsers = new Map(); // username -> user data
const callRooms = new Map(); // callId -> call data
const userSockets = new Map(); // username -> socket

// Friends system
const friendships = new Map(); // username -> { friends: [], pending: [], blocked: [] }
const serverInvitations = new Map(); // inviteId -> { serverId, from, to, serverName, createdAt }

// Message counters
let messageIdCounter = 1;
let serverIdCounter = 1;
let roomIdCounter = 1;
let callIdCounter = 1;

// Admin configuration
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = '94730005';

// Initialize default data
function initializeData() {
    // Create admin account
    bcrypt.hash(ADMIN_PASSWORD, 10).then(hashedPassword => {
        users.set(ADMIN_USERNAME, {
            username: ADMIN_USERNAME,
            email: 'admin@ods-chat.local',
            password: hashedPassword,
            isAdmin: true,
            createdAt: new Date().toISOString(),
            avatar: null,
            status: 'online'
        });
        console.log('✓ Konto admina utworzone (użytkownik: admin, hasło: 94730005)');
    });

    // Create default server
    const defaultServer = {
        id: 'default',
        name: 'Główny Serwer',
        owner: ADMIN_USERNAME,
        icon: null,
        description: 'Główny serwer ODS Chat',
        createdAt: new Date().toISOString(),
        rooms: ['general', 'off-topic'],
        members: [ADMIN_USERNAME]
    };
    servers.set(defaultServer.id, defaultServer);

    // Create default rooms
    const defaultRooms = [
        { id: 'general', serverId: 'default', name: 'General', type: 'text', createdAt: new Date().toISOString() },
        { id: 'off-topic', serverId: 'default', name: 'Off-Topic', type: 'text', createdAt: new Date().toISOString() }
    ];
    defaultRooms.forEach(room => rooms.set(room.id, room));
    messages.set('default', []);

    console.log('✓ Dane domyślne zainicjalizowane');
}

initializeData();

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Brak tokena autoryzacji' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: 'Nieprawidłowy token' });
        }
        req.user = user;
        next();
    });
};

// Admin middleware
const requireAdmin = (req, res, next) => {
    const user = users.get(req.user.username);
    if (!user || !user.isAdmin) {
        return res.status(403).json({ message: 'Wymagane uprawnienia administratora' });
    }
    next();
};

// ==================== AUTH ROUTES ====================

// Register
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validation
        if (!username || !email || !password) {
            return res.status(400).json({ message: 'Wszystkie pola są wymagane' });
        }

        if (username.length < 3) {
            return res.status(400).json({ message: 'Nazwa użytkownika musi mieć minimum 3 znaki' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Hasło musi mieć minimum 6 znaków' });
        }

        // Block admin username
        if (username.toLowerCase() === 'admin') {
            return res.status(400).json({ message: 'Ta nazwa użytkownika jest zarezerwowana' });
        }

        // Check if user exists
        if (users.has(username)) {
            return res.status(400).json({ message: 'Użytkownik już istnieje' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = {
            username,
            email,
            password: hashedPassword,
            isAdmin: false,
            createdAt: new Date().toISOString(),
            avatar: null,
            status: 'online'
        };

        users.set(username, user);

        // Add to default server
        const defaultServer = servers.get('default');
        if (defaultServer && !defaultServer.members.includes(username)) {
            defaultServer.members.push(username);
        }

        res.status(201).json({ 
            message: 'Użytkownik zarejestrowany pomyślnie',
            user: { username, email }
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ message: 'Błąd serwera' });
    }
});

// Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validation
        if (!username || !password) {
            return res.status(400).json({ message: 'Nazwa użytkownika i hasło są wymagane' });
        }

        // Find user
        const user = users.get(username);
        if (!user) {
            return res.status(401).json({ message: 'Nieprawidłowa nazwa użytkownika lub hasło' });
        }

        // Check password
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ message: 'Nieprawidłowa nazwa użytkownika lub hasło' });
        }

        // Generate token
        const token = jwt.sign(
            { username: user.username, email: user.email, isAdmin: user.isAdmin },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Update user status
        user.status = 'online';
        onlineUsers.set(username, user);

        res.json({
            message: 'Zalogowano pomyślnie',
            token,
            user: {
                username: user.username,
                email: user.email,
                isAdmin: user.isAdmin,
                avatar: user.avatar,
                status: user.status
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Błąd serwera' });
    }
});

// Get current user
app.get('/api/auth/me', authenticateToken, (req, res) => {
    const user = users.get(req.user.username);
    if (!user) {
        return res.status(404).json({ message: 'Użytkownik nie znaleziony' });
    }

    res.json({
        user: {
            username: user.username,
            email: user.email,
            isAdmin: user.isAdmin,
            avatar: user.avatar,
            status: user.status,
            createdAt: user.createdAt
        }
    });
});

// Logout
app.post('/api/auth/logout', authenticateToken, (req, res) => {
    const user = users.get(req.user.username);
    if (user) {
        user.status = 'offline';
        onlineUsers.delete(req.user.username);
    }
    res.json({ message: 'Wylogowano pomyślnie' });
});

// ==================== SERVER ROUTES ====================

// Get all servers
app.get('/api/servers', authenticateToken, (req, res) => {
    const userServers = [];
    servers.forEach((server, id) => {
        if (server.members.includes(req.user.username)) {
            userServers.push({
                id: server.id,
                name: server.name,
                icon: server.icon,
                description: server.description,
                memberCount: server.members.length,
                owner: server.owner,
                createdAt: server.createdAt
            });
        }
    });
    res.json({ servers: userServers });
});

// Create server
app.post('/api/servers', authenticateToken, (req, res) => {
    const { name, description, icon } = req.body;

    if (!name || name.trim().length < 2) {
        return res.status(400).json({ message: 'Nazwa serwera musi mieć minimum 2 znaki' });
    }

    const serverId = `server-${serverIdCounter++}`;
    const server = {
        id: serverId,
        name: name.trim(),
        owner: req.user.username,
        icon: icon || null,
        description: description || '',
        createdAt: new Date().toISOString(),
        rooms: [],
        members: [req.user.username]
    };

    servers.set(serverId, server);

    // Create default room for new server
    const roomId = `room-${roomIdCounter++}`;
    const room = {
        id: roomId,
        serverId: serverId,
        name: 'general',
        type: 'text',
        createdAt: new Date().toISOString()
    };
    rooms.set(roomId, room);
    server.rooms.push(roomId);
    messages.set(serverId, []);

    res.status(201).json({
        message: 'Serwer utworzony pomyślnie',
        server: {
            id: server.id,
            name: server.name,
            description: server.description,
            icon: server.icon
        }
    });
});

// Get server details
app.get('/api/servers/:serverId', authenticateToken, (req, res) => {
    const server = servers.get(req.params.serverId);
    if (!server) {
        return res.status(404).json({ message: 'Serwer nie znaleziony' });
    }

    if (!server.members.includes(req.user.username)) {
        return res.status(403).json({ message: 'Nie masz dostępu do tego serwera' });
    }

    // Get rooms
    const serverRooms = [];
    server.rooms.forEach(roomId => {
        const room = rooms.get(roomId);
        if (room) serverRooms.push(room);
    });

    res.json({
        server: {
            id: server.id,
            name: server.name,
            icon: server.icon,
            description: server.description,
            owner: server.owner,
            memberCount: server.members.length,
            members: server.members,
            createdAt: server.createdAt
        },
        rooms: serverRooms
    });
});

// Delete server (owner only)
app.delete('/api/servers/:serverId', authenticateToken, (req, res) => {
    const server = servers.get(req.params.serverId);
    if (!server) {
        return res.status(404).json({ message: 'Serwer nie znaleziony' });
    }

    if (server.owner !== req.user.username && !users.get(req.user.username)?.isAdmin) {
        return res.status(403).json({ message: 'Tylko właściciel może usunąć serwer' });
    }

    // Delete all rooms in server
    server.rooms.forEach(roomId => rooms.delete(roomId));
    messages.delete(req.params.serverId);
    servers.delete(req.params.serverId);

    res.json({ message: 'Serwer usunięty pomyślnie' });
});

// ==================== ROOM ROUTES ====================

// Create room
app.post('/api/servers/:serverId/rooms', authenticateToken, (req, res) => {
    const server = servers.get(req.params.serverId);
    if (!server) {
        return res.status(404).json({ message: 'Serwer nie znaleziony' });
    }

    if (server.owner !== req.user.username && !users.get(req.user.username)?.isAdmin) {
        return res.status(403).json({ message: 'Tylko właściciel może dodawać pokoje' });
    }

    const { name, type } = req.body;
    if (!name || name.trim().length < 2) {
        return res.status(400).json({ message: 'Nazwa pokoju musi mieć minimum 2 znaki' });
    }

    const roomId = `room-${roomIdCounter++}`;
    const room = {
        id: roomId,
        serverId: req.params.serverId,
        name: name.trim(),
        type: type || 'text',
        createdAt: new Date().toISOString()
    };

    rooms.set(roomId, room);
    server.rooms.push(roomId);

    res.status(201).json({
        message: 'Pokój utworzony pomyślnie',
        room: room
    });
});

// Get room messages
app.get('/api/servers/:serverId/rooms/:roomId/messages', authenticateToken, (req, res) => {
    const server = servers.get(req.params.serverId);
    if (!server) {
        return res.status(404).json({ message: 'Serwer nie znaleziony' });
    }

    if (!server.members.includes(req.user.username)) {
        return res.status(403).json({ message: 'Nie masz dostępu do tego serwera' });
    }

    const room = rooms.get(req.params.roomId);
    if (!room || room.serverId !== req.params.serverId) {
        return res.status(404).json({ message: 'Pokój nie znaleziony' });
    }

    const serverMessages = messages.get(req.params.serverId) || [];
    const roomMessages = serverMessages.filter(m => m.roomId === req.params.roomId);

    res.json({
        messages: roomMessages.slice(-50),
        total: roomMessages.length
    });
});

// Send message to room
app.post('/api/servers/:serverId/rooms/:roomId/messages', authenticateToken, (req, res) => {
    const server = servers.get(req.params.serverId);
    if (!server) {
        return res.status(404).json({ message: 'Serwer nie znaleziony' });
    }

    if (!server.members.includes(req.user.username)) {
        return res.status(403).json({ message: 'Nie masz dostępu do tego serwera' });
    }

    const room = rooms.get(req.params.roomId);
    if (!room || room.serverId !== req.params.serverId) {
        return res.status(404).json({ message: 'Pokój nie znaleziony' });
    }

    const { text } = req.body;
    if (!text || text.trim().length === 0) {
        return res.status(400).json({ message: 'Treść wiadomości jest wymagana' });
    }

    if (text.length > 2000) {
        return res.status(400).json({ message: 'Wiadomość jest zbyt długa (max 2000 znaków)' });
    }

    const message = {
        id: messageIdCounter++,
        roomId: req.params.roomId,
        serverId: req.params.serverId,
        text: text.trim(),
        sender: req.user.username,
        createdAt: new Date().toISOString()
    };

    if (!messages.has(req.params.serverId)) {
        messages.set(req.params.serverId, []);
    }
    messages.get(req.params.serverId).push(message);

    // Keep only last 1000 messages per server
    const serverMessages = messages.get(req.params.serverId);
    if (serverMessages.length > 1000) {
        serverMessages.shift();
    }

    res.status(201).json({
        message: 'Wiadomość wysłana',
        data: message
    });
});

// ==================== LEGACY CHAT ROUTES (for backward compatibility) ====================

// Get messages (legacy)
app.get('/api/chat/messages', authenticateToken, (req, res) => {
    const serverMessages = messages.get('default') || [];
    res.json({
        messages: serverMessages.slice(-50),
        total: serverMessages.length
    });
});

// Send message (legacy)
app.post('/api/chat/messages', authenticateToken, (req, res) => {
    const { text } = req.body;
    if (!text || text.trim().length === 0) {
        return res.status(400).json({ message: 'Treść wiadomości jest wymagana' });
    }

    const message = {
        id: messageIdCounter++,
        text: text.trim(),
        sender: req.user.username,
        createdAt: new Date().toISOString()
    };

    if (!messages.has('default')) {
        messages.set('default', []);
    }
    messages.get('default').push(message);

    res.status(201).json({
        message: 'Wiadomość wysłana',
        data: message
    });
});

// ==================== USER ROUTES ====================

// Get online users
app.get('/api/users/online', authenticateToken, (req, res) => {
    const online = [];
    onlineUsers.forEach((user, username) => {
        online.push({
            username: user.username,
            status: user.status,
            avatar: user.avatar
        });
    });
    res.json({ users: online, count: online.length });
});

// Get user profile
app.get('/api/users/:username', authenticateToken, (req, res) => {
    const user = users.get(req.params.username);
    if (!user) {
        return res.status(404).json({ message: 'Użytkownik nie znaleziony' });
    }

    res.json({
        user: {
            username: user.username,
            email: user.email,
            avatar: user.avatar,
            status: user.status,
            createdAt: user.createdAt,
            isAdmin: user.isAdmin
        }
    });
});

// Update user profile
app.put('/api/users/profile', authenticateToken, (req, res) => {
    const user = users.get(req.user.username);
    if (!user) {
        return res.status(404).json({ message: 'Użytkownik nie znaleziony' });
    }

    const { avatar, status } = req.body;
    if (avatar !== undefined) user.avatar = avatar;
    if (status !== undefined) user.status = status;

    res.json({
        message: 'Profil zaktualizowany',
        user: {
            username: user.username,
            avatar: user.avatar,
            status: user.status
        }
    });
});

// ==================== FRIENDS SYSTEM ROUTES ====================

// Get friends list
app.get('/api/friends', authenticateToken, (req, res) => {
    const username = req.user.username;
    let friendData = friendships.get(username);
    
    if (!friendData) {
        friendData = { friends: [], pending: [], blocked: [], sent: [] };
        friendships.set(username, friendData);
    }
    
    // Get full friend profiles
    const friends = friendData.friends.map(friendUsername => {
        const friend = users.get(friendUsername);
        if (friend) {
            return {
                username: friend.username,
                avatar: friend.avatar,
                status: friend.status
            };
        }
        return { username: friendUsername, status: 'offline' };
    });
    
    const pending = friendData.pending.map(fromUsername => {
        const fromUser = users.get(fromUsername);
        if (fromUser) {
            return {
                username: fromUser.username,
                avatar: fromUser.avatar,
                status: fromUser.status
            };
        }
        return { username: fromUsername, status: 'offline' };
    });
    
    const sent = friendData.sent.map(toUsername => {
        const toUser = users.get(toUsername);
        if (toUser) {
            return {
                username: toUser.username,
                avatar: toUser.avatar,
                status: toUser.status
            };
        }
        return { username: toUsername, status: 'offline' };
    });
    
    res.json({ friends, pending, sent, blocked: friendData.blocked });
});

// Send friend request
app.post('/api/friends/request', authenticateToken, (req, res) => {
    const { username: targetUsername } = req.body;
    const currentUsername = req.user.username;
    
    if (!targetUsername) {
        return res.status(400).json({ message: 'Nazwa użytkownika jest wymagana' });
    }
    
    if (targetUsername === currentUsername) {
        return res.status(400).json({ message: 'Nie możesz dodać siebie do znajomych' });
    }
    
    const targetUser = users.get(targetUsername);
    if (!targetUser) {
        return res.status(404).json({ message: 'Użytkownik nie znaleziony' });
    }
    
    let targetFriendData = friendships.get(targetUsername);
    if (!targetFriendData) {
        targetFriendData = { friends: [], pending: [], blocked: [], sent: [] };
        friendships.set(targetUsername, targetFriendData);
    }
    
    let currentFriendData = friendships.get(currentUsername);
    if (!currentFriendData) {
        currentFriendData = { friends: [], pending: [], blocked: [], sent: [] };
        friendships.set(currentUsername, currentFriendData);
    }
    
    // Check if already friends
    if (currentFriendData.friends.includes(targetUsername)) {
        return res.status(400).json({ message: 'Użytkownik jest już Twoim znajomym' });
    }
    
    // Check if already sent request
    if (currentFriendData.sent.includes(targetUsername)) {
        return res.status(400).json({ message: 'Wysłałeś już zaproszenie do tego użytkownika' });
    }
    
    // Check if blocked
    if (targetFriendData.blocked.includes(currentUsername)) {
        return res.status(400).json({ message: 'Nie możesz wysłać zaproszenia do tego użytkownika' });
    }
    
    // Add to pending requests
    if (!targetFriendData.pending.includes(currentUsername)) {
        targetFriendData.pending.push(currentUsername);
    }
    
    // Add to sent requests
    if (!currentFriendData.sent.includes(targetUsername)) {
        currentFriendData.sent.push(targetUsername);
    }
    
    res.json({ message: 'Zaproszenie do znajomych wysłane' });
});

// Accept friend request
app.post('/api/friends/accept', authenticateToken, (req, res) => {
    const { username: fromUsername } = req.body;
    const currentUsername = req.user.username;
    
    let currentFriendData = friendships.get(currentUsername);
    if (!currentFriendData) {
        currentFriendData = { friends: [], pending: [], blocked: [], sent: [] };
        friendships.set(currentUsername, currentFriendData);
    }
    
    if (!currentFriendData.pending.includes(fromUsername)) {
        return res.status(400).json({ message: 'Nie masz zaproszenia od tego użytkownika' });
    }
    
    let fromFriendData = friendships.get(fromUsername);
    if (!fromFriendData) {
        fromFriendData = { friends: [], pending: [], blocked: [], sent: [] };
        friendships.set(fromUsername, fromFriendData);
    }
    
    // Add to friends list for both users
    if (!currentFriendData.friends.includes(fromUsername)) {
        currentFriendData.friends.push(fromUsername);
    }
    
    if (!fromFriendData.friends.includes(currentUsername)) {
        fromFriendData.friends.push(currentUsername);
    }
    
    // Remove from pending and sent
    currentFriendData.pending = currentFriendData.pending.filter(u => u !== fromUsername);
    fromFriendData.sent = fromFriendData.sent.filter(u => u !== currentUsername);
    
    res.json({ message: 'Zaproszenie zaakceptowane' });
});

// Decline friend request
app.post('/api/friends/decline', authenticateToken, (req, res) => {
    const { username: fromUsername } = req.body;
    const currentUsername = req.user.username;
    
    let currentFriendData = friendships.get(currentUsername);
    if (!currentFriendData) {
        currentFriendData = { friends: [], pending: [], blocked: [], sent: [] };
        friendships.set(currentUsername, currentFriendData);
    }
    
    // Remove from pending
    currentFriendData.pending = currentFriendData.pending.filter(u => u !== fromUsername);
    
    // Also remove from sender's sent list
    let fromFriendData = friendships.get(fromUsername);
    if (fromFriendData) {
        fromFriendData.sent = fromFriendData.sent.filter(u => u !== currentUsername);
    }
    
    res.json({ message: 'Zaproszenie odrzucone' });
});

// Remove friend
app.delete('/api/friends/:username', authenticateToken, (req, res) => {
    const { username: friendUsername } = req.params;
    const currentUsername = req.user.username;
    
    let currentFriendData = friendships.get(currentUsername);
    let friendFriendData = friendships.get(friendUsername);
    
    if (currentFriendData) {
        currentFriendData.friends = currentFriendData.friends.filter(u => u !== friendUsername);
    }
    
    if (friendFriendData) {
        friendFriendData.friends = friendFriendData.friends.filter(u => u !== currentUsername);
    }
    
    res.json({ message: 'Znajomy usunięty' });
});

// Block user
app.post('/api/friends/block', authenticateToken, (req, res) => {
    const { username: blockUsername } = req.body;
    const currentUsername = req.user.username;
    
    let currentFriendData = friendships.get(currentUsername);
    if (!currentFriendData) {
        currentFriendData = { friends: [], pending: [], blocked: [], sent: [] };
        friendships.set(currentUsername, currentFriendData);
    }
    
    // Remove from friends, pending, sent
    currentFriendData.friends = currentFriendData.friends.filter(u => u !== blockUsername);
    currentFriendData.pending = currentFriendData.pending.filter(u => u !== blockUsername);
    currentFriendData.sent = currentFriendData.sent.filter(u => u !== blockUsername);
    
    if (!currentFriendData.blocked.includes(blockUsername)) {
        currentFriendData.blocked.push(blockUsername);
    }
    
    // Also remove from other user's lists
    let blockFriendData = friendships.get(blockUsername);
    if (blockFriendData) {
        blockFriendData.friends = blockFriendData.friends.filter(u => u !== currentUsername);
        blockFriendData.pending = blockFriendData.pending.filter(u => u !== currentUsername);
        blockFriendData.sent = blockFriendData.sent.filter(u => u !== currentUsername);
    }
    
    res.json({ message: 'Użytkownik zablokowany' });
});

// ==================== SERVER INVITATION ROUTES ====================

// Generate server invitation
app.post('/api/servers/:serverId/invite', authenticateToken, (req, res) => {
    const server = servers.get(req.params.serverId);
    if (!server) {
        return res.status(404).json({ message: 'Serwer nie znaleziony' });
    }
    
    if (!server.members.includes(req.user.username)) {
        return res.status(403).json({ message: 'Nie jesteś członkiem tego serwera' });
    }
    
    const inviteId = `inv-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const invitation = {
        id: inviteId,
        serverId: server.id,
        serverName: server.name,
        from: req.user.username,
        to: null, // null means public invite, specific username means direct
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
        used: false
    };
    
    serverInvitations.set(inviteId, invitation);
    
    res.json({ 
        inviteId: inviteId,
        serverName: server.name,
        message: 'Zaproszenie wygenerowane'
    });
});

// Send direct server invitation
app.post('/api/servers/:serverId/invite-user', authenticateToken, (req, res) => {
    const server = servers.get(req.params.serverId);
    if (!server) {
        return res.status(404).json({ message: 'Serwer nie znaleziony' });
    }
    
    if (!server.members.includes(req.user.username)) {
        return res.status(403).json({ message: 'Nie jesteś członkiem tego serwera' });
    }
    
    const { toUsername } = req.body;
    if (!toUsername) {
        return res.status(400).json({ message: 'Nazwa użytkownika jest wymagana' });
    }
    
    const targetUser = users.get(toUsername);
    if (!targetUser) {
        return res.status(404).json({ message: 'Użytkownik nie znaleziony' });
    }
    
    // Check if user is already a member
    if (server.members.includes(toUsername)) {
        return res.status(400).json({ message: 'Użytkownik jest już członkiem serwera' });
    }
    
    const inviteId = `inv-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const invitation = {
        id: inviteId,
        serverId: server.id,
        serverName: server.name,
        from: req.user.username,
        to: toUsername,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        used: false
    };
    
    serverInvitations.set(inviteId, invitation);
    
    res.json({ 
        inviteId: inviteId,
        serverName: server.name,
        toUsername: toUsername,
        message: 'Zaproszenie wysłane do użytkownika'
    });
});

// Get pending invitations for current user
app.get('/api/invitations', authenticateToken, (req, res) => {
    const userInvitations = [];
    serverInvitations.forEach((invite, id) => {
        if (invite.to === req.user.username && !invite.used) {
            userInvitations.push({
                id: invite.id,
                serverId: invite.serverId,
                serverName: invite.serverName,
                from: invite.from,
                createdAt: invite.createdAt
            });
        }
    });
    
    res.json({ invitations: userInvitations });
});

// Accept server invitation
app.post('/api/invitations/:inviteId/accept', authenticateToken, (req, res) => {
    const invitation = serverInvitations.get(req.params.inviteId);
    if (!invitation) {
        return res.status(404).json({ message: 'Zaproszenie nie znalezione' });
    }
    
    if (invitation.to && invitation.to !== req.user.username) {
        return res.status(403).json({ message: 'To zaproszenie nie jest dla Ciebie' });
    }
    
    if (invitation.used) {
        return res.status(400).json({ message: 'Zaproszenie zostało już wykorzystane' });
    }
    
    const server = servers.get(invitation.serverId);
    if (!server) {
        return res.status(404).json({ message: 'Serwer nie istnieje' });
    }
    
    // Add user to server
    if (!server.members.includes(req.user.username)) {
        server.members.push(req.user.username);
    }
    
    invitation.used = true;
    
    res.json({ 
        message: 'Dołączyłeś do serwera ' + server.name,
        server: {
            id: server.id,
            name: server.name
        }
    });
});

// Decline server invitation
app.post('/api/invitations/:inviteId/decline', authenticateToken, (req, res) => {
    const invitation = serverInvitations.get(req.params.inviteId);
    if (!invitation) {
        return res.status(404).json({ message: 'Zaproszenie nie znalezione' });
    }
    
    if (invitation.to && invitation.to !== req.user.username) {
        return res.status(403).json({ message: 'To zaproszenie nie jest dla Ciebie' });
    }
    
    invitation.used = true; // Mark as declined/used
    
    res.json({ message: 'Zaproszenie odrzucone' });
});

// ==================== DIRECT MESSAGE ROUTES ====================

// DM data storage
const directMessages = new Map(); // "user1-user2" -> messages[]

// Get or create DM key
function getDmKey(user1, user2) {
    return [user1, user2].sort().join('-');
}

// Get DM messages
app.get('/api/dm/:username', authenticateToken, (req, res) => {
    const otherUser = req.params.username;
    const currentUser = req.user.username;
    
    const dmKey = getDmKey(currentUser, otherUser);
    const dmMessages = directMessages.get(dmKey) || [];
    
    res.json({ 
        messages: dmMessages.slice(-50),
        with: otherUser
    });
});

// Send DM message
app.post('/api/dm/:username', authenticateToken, (req, res) => {
    const otherUser = req.params.username;
    const currentUser = req.user.username;
    const { text } = req.body;
    
    if (!text || text.trim().length === 0) {
        return res.status(400).json({ message: 'Treść wiadomości jest wymagana' });
    }
    
    // Check if users are friends
    const currentFriendData = friendships.get(currentUser);
    if (!currentFriendData || !currentFriendData.friends.includes(otherUser)) {
        return res.status(403).json({ message: 'Możesz wysyłać wiadomości tylko do znajomych' });
    }
    
    const dmKey = getDmKey(currentUser, otherUser);
    if (!directMessages.has(dmKey)) {
        directMessages.set(dmKey, []);
    }
    
    const message = {
        id: messageIdCounter++,
        from: currentUser,
        to: otherUser,
        text: text.trim(),
        createdAt: new Date().toISOString()
    };
    
    directMessages.get(dmKey).push(message);
    
    res.status(201).json({
        message: 'Wiadomość wysłana',
        data: message
    });
});

// ==================== VOICE CHANNEL ROUTES ====================

// Voice channels data
const voiceChannels = new Map(); // serverId -> { channelId: { id, name, users: [] } }

// Get voice channels for server
app.get('/api/servers/:serverId/voice', authenticateToken, (req, res) => {
    const server = servers.get(req.params.serverId);
    if (!server) {
        return res.status(404).json({ message: 'Serwer nie znaleziony' });
    }
    
    if (!server.members.includes(req.user.username)) {
        return res.status(403).json({ message: 'Nie masz dostępu do tego serwera' });
    }
    
    let serverVoiceChannels = voiceChannels.get(req.params.serverId);
    if (!serverVoiceChannels) {
        serverVoiceChannels = {
            'general-voice': { id: 'general-voice', name: 'General Voice', users: [] }
        };
        voiceChannels.set(req.params.serverId, serverVoiceChannels);
    }
    
    res.json({ channels: Object.values(serverVoiceChannels) });
});

// Join voice channel
app.post('/api/servers/:serverId/voice/:channelId/join', authenticateToken, (req, res) => {
    const server = servers.get(req.params.serverId);
    if (!server) {
        return res.status(404).json({ message: 'Serwer nie znaleziony' });
    }
    
    if (!server.members.includes(req.user.username)) {
        return res.status(403).json({ message: 'Nie masz dostępu do tego serwera' });
    }
    
    let serverVoiceChannels = voiceChannels.get(req.params.serverId);
    if (!serverVoiceChannels) {
        serverVoiceChannels = {};
        voiceChannels.set(req.params.serverId, serverVoiceChannels);
    }
    
    const channelId = req.params.channelId;
    if (!serverVoiceChannels[channelId]) {
        serverVoiceChannels[channelId] = { id: channelId, name: channelId, users: [] };
    }
    
    // Remove from other voice channels
    Object.values(serverVoiceChannels).forEach(channel => {
        channel.users = channel.users.filter(u => u !== req.user.username);
    });
    
    // Add to this channel
    if (!serverVoiceChannels[channelId].users.includes(req.user.username)) {
        serverVoiceChannels[channelId].users.push(req.user.username);
    }
    
    res.json({
        message: 'Dołączono do kanału głosowego',
        channel: serverVoiceChannels[channelId]
    });
});

// Leave voice channel
app.post('/api/servers/:serverId/voice/:channelId/leave', authenticateToken, (req, res) => {
    const serverVoiceChannels = voiceChannels.get(req.params.serverId);
    if (!serverVoiceChannels) {
        return res.json({ message: 'Nie jesteś na żadnym kanale głosowym' });
    }
    
    const channel = serverVoiceChannels[req.params.channelId];
    if (channel) {
        channel.users = channel.users.filter(u => u !== req.user.username);
    }
    
    res.json({ message: 'Opuszczono kanał głosowy' });
});

// ==================== WEBRTC CALL ROUTES ====================

// Create call room
app.post('/api/calls', authenticateToken, (req, res) => {
    const { serverId, roomId, type } = req.body;
    
    if (!serverId || !roomId) {
        return res.status(400).json({ message: 'serverId i roomId są wymagane' });
    }

    const server = servers.get(serverId);
    if (!server || !server.members.includes(req.user.username)) {
        return res.status(403).json({ message: 'Nie masz dostępu do tego serwera' });
    }

    const callId = `call-${callIdCounter++}`;
    const call = {
        id: callId,
        serverId,
        roomId,
        type: type || 'video', // 'video' or 'audio'
        host: req.user.username,
        participants: [req.user.username],
        createdAt: new Date().toISOString(),
        active: true
    };

    callRooms.set(callId, call);

    res.status(201).json({
        message: 'Pokój rozmów utworzony',
        call: call
    });
});

// Join call
app.post('/api/calls/:callId/join', authenticateToken, (req, res) => {
    const call = callRooms.get(req.params.callId);
    if (!call) {
        return res.status(404).json({ message: 'Pokój rozmów nie znaleziony' });
    }

    if (!call.active) {
        return res.status(400).json({ message: 'Ten pokój rozmów jest już zakończony' });
    }

    if (!call.participants.includes(req.user.username)) {
        call.participants.push(req.user.username);
    }

    res.json({
        message: 'Dołączono do rozmowy',
        call: call
    });
});

// Leave call
app.post('/api/calls/:callId/leave', authenticateToken, (req, res) => {
    const call = callRooms.get(req.params.callId);
    if (!call) {
        return res.status(404).json({ message: 'Pokój rozmów nie znaleziony' });
    }

    const index = call.participants.indexOf(req.user.username);
    if (index > -1) {
        call.participants.splice(index, 1);
    }

    // If host leaves, end the call
    if (call.host === req.user.username || call.participants.length === 0) {
        call.active = false;
    }

    res.json({
        message: 'Opuszczono rozmowę',
        participants: call.participants
    });
});

// Get call info
app.get('/api/calls/:callId', authenticateToken, (req, res) => {
    const call = callRooms.get(req.params.callId);
    if (!call) {
        return res.status(404).json({ message: 'Pokój rozmów nie znaleziony' });
    }

    res.json({ call: call });
});

// ==================== ADMIN ROUTES ====================

// Get all users (admin only)
app.get('/api/admin/users', authenticateToken, requireAdmin, (req, res) => {
    const allUsers = [];
    users.forEach((user, username) => {
        allUsers.push({
            username: user.username,
            email: user.email,
            isAdmin: user.isAdmin,
            status: user.status,
            createdAt: user.createdAt
        });
    });
    res.json({ users: allUsers });
});

// Get all servers (admin only)
app.get('/api/admin/servers', authenticateToken, requireAdmin, (req, res) => {
    const allServers = [];
    servers.forEach((server, id) => {
        allServers.push({
            id: server.id,
            name: server.name,
            owner: server.owner,
            memberCount: server.members.length,
            roomCount: server.rooms.length,
            createdAt: server.createdAt
        });
    });
    res.json({ servers: allServers });
});

// Get system stats (admin only)
app.get('/api/admin/stats', authenticateToken, requireAdmin, (req, res) => {
    let totalMessages = 0;
    messages.forEach(msgs => totalMessages += msgs.length);

    res.json({
        stats: {
            totalUsers: users.size,
            totalServers: servers.size,
            totalRooms: rooms.size,
            totalMessages: totalMessages,
            onlineUsers: onlineUsers.size,
            activeCalls: Array.from(callRooms.values()).filter(c => c.active).length
        }
    });
});

// ==================== STATIC FILES ====================

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/download', (req, res) => {
    res.sendFile(path.join(__dirname, 'download.html'));
});

// ==================== START SERVER ====================

app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════════╗
║                                                                ║
║   ██████╗ ███████╗████████╗██████╗  ██████╗                                            ║
║   ██╔══██╗██╔════╝╚══██╔══╝██╔══██╗██╔═══██╗                                           ║
║   ██████╔╝█████╗     ██║   ██████╔╝██║   ██║                                           ║
║   ██╔══██╗██╔══╝     ██║   ██╔══██╗██║   ██║                                           ║
║   ██║  ██║███████╗   ██║   ██║  ██║╚██████╔╝                                           ║
║   ╚═╝  ╚═╝╚══════╝   ╚═╝   ╚═╝  ╚═╝ ╚═════╝                                            ║
║                                                                ║
║   ██████╗ ███████╗███████╗██╗     ██╗███╗   ██╗███████╗                                ║
║   ██╔══██╗██╔════╝██╔════╝██║     ██║████╗  ██║██╔════╝                                ║
║   ██████╔╝█████╗  █████╗  ██║     ██║██╔██╗ ██║█████╗                                  ║
║   ██╔══██╗██╔══╝  ██╔══╝  ██║     ██║██║╚██╗██║██╔══╝                                  ║
║   ██║  ██║███████╗███████╗███████╗██║██║ ╚████║███████╗                                ║
║   ╚═╝  ╚═╝╚══════╝╚══════╝╚══════╝╚═╝╚═╝  ╚═══╝╚══════╝                                ║
║                                                                ║
║   ODS Chat Server v2.0                                         ║
║   Stworzone przez Karol Kopec 6 es sp11 Bialystok              ║
║                                                                ║
║   ┌────────────────────────────────────────────────────────┐  ║
║   │  Serwer działa na: http://localhost:${PORT}              │  ║
║   │  Admin: admin / 94730005                                │  ║
║   └────────────────────────────────────────────────────────┘  ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝
    `);
});

module.exports = app;
