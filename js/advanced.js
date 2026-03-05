/**
 * ODS Chat - Advanced Features
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 */

// Global application state
const AppState = {
    currentUser: null,
    currentServer: null,
    currentChannel: null,
    servers: [],
    channels: [],
    members: [],
    isAdmin: false,
    callActive: false,
    theme: 'dark',
    settings: {}
};

// Initialize the application
document.addEventListener('DOMContentLoaded', async () => {
    console.log('ODS Chat - Karol Kopec 6 es sp11 Bialystok');
    
    // Load cache and settings
    await SystemFile.loadCache();
    
    // Check if user is logged in
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        const user = JSON.parse(savedUser);
        if (user.token) {
            showChatApp(user);
        }
    }
    
    // Check for updates
    if (typeof UpdateSystem !== 'undefined') {
        UpdateSystem.checkForUpdates();
    }
    
    // Initialize DLL system
    if (typeof ChatDLL !== 'undefined') {
        ChatDLL.initialize();
    }
});

// Show login panel
function showLogin() {
    document.getElementById('loginPanel').classList.remove('hidden');
    document.getElementById('registerPanel').classList.add('hidden');
    document.getElementById('chatApp').classList.add('hidden');
}

// Show register panel
function showRegister() {
    document.getElementById('loginPanel').classList.add('hidden');
    document.getElementById('registerPanel').classList.remove('hidden');
    document.getElementById('chatApp').classList.add('hidden');
}

// Show chat application
function showChatApp(user) {
    AppState.currentUser = user;
    AppState.isAdmin = user.username === 'admin' || user.isAdmin;
    
    document.getElementById('loginPanel').classList.add('hidden');
    document.getElementById('registerPanel').classList.add('hidden');
    document.getElementById('chatApp').classList.remove('hidden');
    
    document.getElementById('loggedUser').textContent = user.username;
    document.getElementById('userAvatar').textContent = user.avatar || '👤';
    
    // Show admin tab if user is admin
    if (AppState.isAdmin) {
        document.getElementById('adminTab').style.display = 'block';
    }
    
    // Load servers
    loadServers();
    
    // Start polling for messages
    startMessagePolling();
}

// Login handler
async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const apiUrl = document.getElementById('apiUrl').value;

    const errorDiv = document.getElementById('loginError');
    errorDiv.textContent = '';

    try {
        API.setBaseUrl(apiUrl);
        const result = await API.auth.login(username, password);
        
        const user = {
            ...result.user,
            token: result.token
        };
        
        localStorage.setItem('currentUser', JSON.stringify(user));
        
        // Save to cache
        SystemFile.saveToCache('lastUser', user.username);
        
        showChatApp(user);
    } catch (error) {
        errorDiv.textContent = error.message || 'Błąd logowania';
    }
}

// Register handler
async function handleRegister(e) {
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
        showLogin();
    } catch (error) {
        errorDiv.textContent = error.message || 'Błąd rejestracji';
    }
}

// External API login
async function loginWithExternalAPI() {
    const apiUrl = 'https://vxnet0x0.github.io/ods-soft/server/clients/api/auth.js';
    
    try {
        // Load external API
        const script = document.createElement('script');
        script.src = apiUrl;
        document.head.appendChild(script);
        
        script.onload = () => {
            if (typeof ExternalAuth !== 'undefined') {
                ExternalAuth.login();
            }
        };
        
        script.onerror = () => {
            document.getElementById('loginError').textContent = 'Nie można połączyć z zewnętrznym API';
        };
    } catch (error) {
        console.error('External API error:', error);
    }
}

// Logout
function logout() {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('authToken');
    
    AppState.currentUser = null;
    AppState.currentServer = null;
    AppState.currentChannel = null;
    AppState.servers = [];
    AppState.channels = [];
    
    showLogin();
}

// Server management
async function loadServers() {
    try {
        const result = await API.servers.getAll();
        AppState.servers = result.servers || [];
        renderServerList();
    } catch (error) {
        console.log('No servers yet or error loading servers');
        // Create demo servers
        AppState.servers = [
            { id: 1, name: 'Główny serwer', icon: '🏠', owner: AppState.currentUser?.username }
        ];
        renderServerList();
    }
}

function renderServerList() {
    const serverList = document.getElementById('serverList');
    serverList.innerHTML = `
        <button class="server-icon home" onclick="showHome()" title="Strona główna">🏠</button>
        <button class="server-icon add" onclick="showCreateServer()" title="Utwórz serwer">➕</button>
    `;
    
    AppState.servers.forEach(server => {
        const serverBtn = document.createElement('button');
        serverBtn.className = 'server-icon';
        serverBtn.textContent = server.icon || '🖥️';
        serverBtn.title = server.name;
        serverBtn.onclick = () => selectServer(server);
        serverList.appendChild(serverBtn);
    });
}

function selectServer(server) {
    AppState.currentServer = server;
    document.getElementById('serverHeader').innerHTML = `<h3>${server.name}</h3>`;
    loadChannels(server.id);
}

async function loadChannels(serverId) {
    try {
        const result = await API.servers.getChannels(serverId);
        AppState.channels = result.channels || [];
    } catch (error) {
        // Default channels
        AppState.channels = [
            { id: 1, name: 'general', type: 'text' },
            { id: 2, name: 'voice', type: 'voice' },
            { id: 3, name: 'media', type: 'text' }
        ];
    }
    renderChannelList();
}

function renderChannelList() {
    const channelList = document.getElementById('channelList');
    channelList.innerHTML = '<h4>Kanały</h4>';
    
    AppState.channels.forEach(channel => {
        const channelBtn = document.createElement('button');
        channelBtn.className = `channel-btn ${channel.type}`;
        channelBtn.innerHTML = `<span class="channel-icon">${channel.type === 'voice' ? '🔊' : '#'}</span> ${channel.name}`;
        channelBtn.onclick = () => selectChannel(channel);
        channelList.appendChild(channelBtn);
    });
    
    // Add channel button (for admins)
    if (AppState.isAdmin) {
        const addChannelBtn = document.createElement('button');
        addChannelBtn.className = 'channel-btn add';
        addChannelBtn.innerHTML = '<span>➕</span> Dodaj kanał';
        addChannelBtn.onclick = showCreateChannel;
        channelList.appendChild(addChannelBtn);
    }
}

function selectChannel(channel) {
    AppState.currentChannel = channel;
    document.getElementById('currentChannel').textContent = channel.name;
    loadMessages();
}

// Create server
function showCreateServer() {
    document.getElementById('createServerModal').classList.remove('hidden');
}

function closeCreateServer() {
    document.getElementById('createServerModal').classList.add('hidden');
}

async function handleCreateServer(e) {
    e.preventDefault();
    const name = document.getElementById('serverName').value;
    const description = document.getElementById('serverDescription').value;
    const isPrivate = document.getElementById('isPrivate').checked;

    try {
        const result = await API.servers.create({
            name,
            description,
            isPrivate
        });
        
        AppState.servers.push(result.server);
        renderServerList();
        closeCreateServer();
        
        // Save to cache
        SystemFile.saveToCache('servers', AppState.servers);
    } catch (error) {
        alert('Błąd tworzenia serwera: ' + error.message);
    }
}

// Show settings
function showSettings() {
    document.getElementById('settingsModal').classList.remove('hidden');
}

function closeSettings() {
    document.getElementById('settingsModal').classList.add('hidden');
}

function showSettingsTab(tab) {
    document.querySelectorAll('.settings-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    
    document.getElementById(`settings${tab.charAt(0).toUpperCase() + tab.slice(1)}`).classList.add('active');
    event.target.classList.add('active');
}

function changeTheme(theme) {
    AppState.theme = theme;
    document.body.setAttribute('data-theme', theme);
    SystemFile.saveToCache('theme', theme);
    
    if (typeof FontSystem !== 'undefined') {
        FontSystem.applyTheme(theme);
    }
}

function changeFontSize(size) {
    document.body.style.fontSize = size + 'px';
    SystemFile.saveToCache('fontSize', size);
}

async function saveSettings() {
    const settings = {
        theme: document.getElementById('themeSelect').value,
        fontSize: document.getElementById('fontSize').value,
        notifications: {
            messages: document.getElementById('notifMessages').checked,
            sounds: document.getElementById('notifSounds').checked,
            desktop: document.getElementById('notifDesktop').checked
        },
        status: document.getElementById('statusSelect').value
    };
    
    AppState.settings = settings;
    
    try {
        await API.user.updateSettings(settings);
    } catch (error) {
        console.log('Settings saved locally');
    }
    
    SystemFile.saveToCache('settings', settings);
    closeSettings();
    showNotification('Ustawienia zapisane!');
}

// Video/Audio calls
function showVideoCall() {
    if (!AppState.currentChannel) {
        alert('Wybierz kanał aby rozpocząć rozmowę wideo');
        return;
    }
    
    document.getElementById('videoCallModal').classList.remove('hidden');
    
    if (typeof WebRTC !== 'undefined') {
        WebRTC.startVideoCall();
    }
}

function showAudioCall() {
    if (!AppState.currentChannel) {
        alert('Wybierz kanał aby rozpocząć rozmowę audio');
        return;
    }
    
    document.getElementById('videoCallModal').classList.remove('hidden');
    
    if (typeof WebRTC !== 'undefined') {
        WebRTC.startAudioCall();
    }
}

function closeVideoCall() {
    document.getElementById('videoCallModal').classList.add('hidden');
    
    if (typeof WebRTC !== 'undefined') {
        WebRTC.endCall();
    }
}

function toggleMute() {
    if (typeof WebRTC !== 'undefined') {
        WebRTC.toggleMute();
    }
}

function toggleVideo() {
    if (typeof WebRTC !== 'undefined') {
        WebRTC.toggleVideo();
    }
}

function shareScreen() {
    if (typeof WebRTC !== 'undefined') {
        WebRTC.shareScreen();
    }
}

function endCall() {
    closeVideoCall();
}

// Members
function showMembers() {
    const sidebar = document.getElementById('membersSidebar');
    sidebar.classList.toggle('hidden');
    
    if (!sidebar.classList.contains('hidden')) {
        loadMembers();
    }
}

async function loadMembers() {
    if (!AppState.currentServer) return;
    
    try {
        const result = await API.servers.getMembers(AppState.currentServer.id);
        AppState.members = result.members || [];
    } catch (error) {
        AppState.members = [
            { username: AppState.currentUser?.username, status: 'online', role: 'admin' }
        ];
    }
    
    renderMembers();
}

function renderMembers() {
    const membersList = document.getElementById('membersList');
    document.getElementById('membersCount').textContent = AppState.members.length;
    
    membersList.innerHTML = AppState.members.map(member => `
        <div class="member-item">
            <span class="member-avatar">${member.avatar || '👤'}</span>
            <span class="member-name">${member.username}</span>
            <span class="member-status ${member.status}">${member.status === 'online' ? '🟢' : '⚪'}</span>
        </div>
    `).join('');
}

// Admin functions
function showUserManagement() {
    alert('Zarządzanie użytkownikami - Funkcja administratorska');
}

function showServerManagement() {
    alert('Zarządzanie serwerami - Funkcja administratorska');
}

function checkForUpdates() {
    if (typeof UpdateSystem !== 'undefined') {
        UpdateSystem.checkForUpdates(true);
    }
}

function showCacheManagement() {
    const cacheInfo = SystemFile.getCacheInfo();
    alert(`Zarządzanie cache:\nRozmiar: ${cacheInfo.size} KB\nPliki: ${cacheInfo.files}`);
}

// Home
function showHome() {
    AppState.currentServer = null;
    AppState.currentChannel = null;
    document.getElementById('serverHeader').innerHTML = '<h3>Strona główna</h3>';
    document.getElementById('channelList').innerHTML = '<h4>Witaj w ODS Chat!</h4><p>Wybierz serwer z listy po lewej</p>';
    document.getElementById('currentChannel').textContent = 'home';
}

// ==================== FRIENDS SYSTEM ====================

// Load friends list
async function loadFriends() {
    try {
        const result = await API.friends.getFriends();
        renderFriendsList(result.friends || []);
        renderPendingFriendsList(result.pending || []);
    } catch (error) {
        console.log('Error loading friends:', error);
    }
}

// Render friends list
function renderFriendsList(friends) {
    const container = document.getElementById('friendsList');
    if (!container) return;
    
    if (friends.length === 0) {
        container.innerHTML = '<p class="empty-message">Brak znajomych</p>';
        return;
    }
    
    container.innerHTML = friends.map(friend => `
        <div class="friend-item">
            <span class="friend-avatar">${friend.avatar || '👤'}</span>
            <div class="friend-info">
                <div class="friend-name">${friend.username}</div>
                <div class="friend-status ${friend.status}">${friend.status === 'online' ? 'Online' : 'Offline'}</div>
            </div>
            <div class="friend-actions">
                <button class="btn btn-small btn-primary" onclick="openDM('${friend.username}')">💬</button>
                <button class="btn btn-small btn-secondary" onclick="removeFriend('${friend.username}')">Usuń</button>
            </div>
        </div>
    `).join('');
}

// Render pending friends list
function renderPendingFriendsList(pending) {
    const container = document.getElementById('pendingFriendsList');
    if (!container) return;
    
    if (pending.length === 0) {
        container.innerHTML = '<p class="empty-message">Brak oczekujących zaproszeń</p>';
        return;
    }
    
    container.innerHTML = pending.map(user => `
        <div class="friend-item">
            <span class="friend-avatar">${user.avatar || '👤'}</span>
            <div class="friend-info">
                <div class="friend-name">${user.username}</div>
                <div class="friend-status">Oczekuje na akceptację</div>
            </div>
            <div class="friend-actions">
                <button class="btn btn-small btn-primary" onclick="acceptFriendRequest('${user.username}')">Akceptuj</button>
                <button class="btn btn-small btn-secondary" onclick="declineFriendRequest('${user.username}')">Odrzuć</button>
            </div>
        </div>
    `).join('');
}

// Add friend
async function addFriend() {
    const input = document.getElementById('addFriendInput');
    const username = input.value.trim();
    
    if (!username) {
        alert('Wpisz nazwę użytkownika');
        return;
    }
    
    try {
        await API.friends.sendRequest(username);
        alert('Zaproszenie wysłane!');
        input.value = '';
        loadFriends();
    } catch (error) {
        alert(error.message || 'Błąd wysyłania zaproszenia');
    }
}

// Accept friend request
async function acceptFriendRequest(username) {
    try {
        await API.friends.acceptRequest(username);
        alert('Znajomy dodany!');
        loadFriends();
    } catch (error) {
        alert(error.message || 'Błąd akceptacji zaproszenia');
    }
}

// Decline friend request
async function declineFriendRequest(username) {
    try {
        await API.friends.declineRequest(username);
        loadFriends();
    } catch (error) {
        alert(error.message || 'Błąd odrzucania zaproszenia');
    }
}

// Remove friend
async function removeFriend(username) {
    if (!confirm(`Czy na pewno chcesz usunąć ${username} ze znajomych?`)) return;
    
    try {
        await API.friends.removeFriend(username);
        alert('Znajomy usunięty');
        loadFriends();
    } catch (error) {
        alert(error.message || 'Błąd usuwania znajomego');
    }
}

// ==================== SERVER INVITATIONS ====================

let currentInvitationId = null;

// Check for pending invitations
async function checkInvitations() {
    try {
        const result = await API.invitations.getPending();
        if (result.invitations && result.invitations.length > 0) {
            showInvitationModal(result.invitations[0]);
        }
    } catch (error) {
        console.log('Error checking invitations:', error);
    }
}

// Show invitation modal
function showInvitationModal(invitation) {
    currentInvitationId = invitation.id;
    document.getElementById('inviteFrom').textContent = invitation.from;
    document.getElementById('inviteServerName').textContent = invitation.serverName;
    document.getElementById('invitationModal').classList.remove('hidden');
}

// Close invitation modal
function closeInvitationModal() {
    document.getElementById('invitationModal').classList.add('hidden');
    currentInvitationId = null;
}

// Accept invitation
async function acceptInvitation() {
    if (!currentInvitationId) return;
    
    try {
        const result = await API.invitations.accept(currentInvitationId);
        alert(result.message);
        closeInvitationModal();
        loadServers();
    } catch (error) {
        alert(error.message || 'Błąd akceptacji zaproszenia');
    }
}

// Decline invitation
async function declineInvitation() {
    if (!currentInvitationId) return;
    
    try {
        await API.invitations.decline(currentInvitationId);
        closeInvitationModal();
    } catch (error) {
        alert(error.message || 'Błąd odrzucania zaproszenia');
    }
}

// Generate server invite
async function generateServerInvite() {
    if (!AppState.currentServer) {
        alert('Wybierz serwer');
        return;
    }
    
    try {
        const result = await API.serverInvite.generateInvite(AppState.currentServer.id);
        prompt('Skopiuj zaproszenie:', `${window.location.origin}/invite/${result.inviteId}`);
    } catch (error) {
        alert(error.message || 'Błąd generowania zaproszenia');
    }
}

// Invite user to server
async function inviteUserToServer() {
    const username = prompt('Wpisz nazwę użytkownika:');
    if (!username) return;
    
    if (!AppState.currentServer) {
        alert('Wybierz serwer');
        return;
    }
    
    try {
        const result = await API.serverInvite.inviteUser(AppState.currentServer.id, username);
        alert(`Zaproszenie wysłane do ${username}!`);
    } catch (error) {
        alert(error.message || 'Błąd wysyłania zaproszenia');
    }
}

// ==================== DIRECT MESSAGES ====================

let currentDMUser = null;
let dmPollInterval = null;

// Open DM
function openDM(username) {
    currentDMUser = username;
    document.getElementById('dmUsername').textContent = username;
    document.getElementById('dmModal').classList.remove('hidden');
    loadDMMessages();
    
    // Start polling for messages
    if (dmPollInterval) clearInterval(dmPollInterval);
    dmPollInterval = setInterval(loadDMMessages, 3000);
}

// Close DM
function closeDmModal() {
    document.getElementById('dmModal').classList.add('hidden');
    currentDMUser = null;
    if (dmPollInterval) {
        clearInterval(dmPollInterval);
        dmPollInterval = null;
    }
}

// Load DM messages
async function loadDMMessages() {
    if (!currentDMUser) return;
    
    try {
        const result = await API.dm.getMessages(currentDMUser);
        renderDMMessages(result.messages || []);
    } catch (error) {
        console.log('Error loading DM messages:', error);
    }
}

// Render DM messages
function renderDMMessages(messages) {
    const container = document.getElementById('dmMessages');
    const currentUsername = API.getUsername();
    
    if (messages.length === 0) {
        container.innerHTML = '<p class="empty-message">Brak wiadomości</p>';
        return;
    }
    
    container.innerHTML = messages.map(msg => `
        <div class="dm-message ${msg.from === currentUsername ? 'sent' : 'received'}">
            <div class="dm-text">${escapeHtml(msg.text)}</div>
            <span class="dm-time">${new Date(msg.createdAt).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
    `).join('');
    
    container.scrollTop = container.scrollHeight;
}

// Send DM message
async function sendDmMessage() {
    const input = document.getElementById('dmInput');
    const text = input.value.trim();
    if (!text || !currentDMUser) return;
    
    try {
        await API.dm.sendMessage(currentDMUser, text);
        input.value = '';
        loadDMMessages();
    } catch (error) {
        alert(error.message || 'Błąd wysyłania wiadomości');
    }
}

// Handle DM enter key
function handleDmEnter(e) {
    if (e.key === 'Enter') {
        sendDmMessage();
    }
}

// Start DM call (voice or video)
async function startDMCall(type) {
    if (!currentDMUser) return;
    
    try {
        // Start the call
        if (type === 'video') {
            showVideoCall();
        } else {
            showVoiceCall();
        }
    } catch (error) {
        alert(error.message || 'Błąd rozpoczynania rozmowy');
    }
}

// ==================== VOICE CALL ====================

function showVoiceCall() {
    document.getElementById('voiceCallModal').classList.remove('hidden');
    document.getElementById('voiceCallStatus').textContent = 'Łączenie...';
    
    if (typeof WebRTC !== 'undefined') {
        WebRTC.startCall('audio');
    }
}

function closeVoiceCall() {
    document.getElementById('voiceCallModal').classList.add('hidden');
    
    if (typeof WebRTC !== 'undefined') {
        WebRTC.endCall();
    }
}

function toggleVoiceMute() {
    if (typeof WebRTC !== 'undefined') {
        const isMuted = WebRTC.toggleMute();
        document.getElementById('voiceMuteBtn').textContent = isMuted ? '🔇' : '🔊';
    }
}

// ==================== POLLING FOR INVITATIONS ====================

// Start invitation polling
function startInvitationPolling() {
    setInterval(checkInvitations, 10000); // Check every 10 seconds
}

// Initialize invitation polling when chat app loads
const originalShowChatApp = showChatApp;
showChatApp = async function(user) {
    originalShowChatApp(user);
    startInvitationPolling();
    loadFriends();
};

// Helper function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show notification
function showNotification(message) {
    // Simple alert for now - could be enhanced with toast notifications
    console.log('Notification:', message);
}

// ==================== VOICE CHANNELS ====================

let currentVoiceChannel = null;

// Load voice channels
async function loadVoiceChannels() {
    if (!AppState.currentServer) return;
    
    try {
        const result = await API.voice.getChannels(AppState.currentServer.id);
        renderVoiceChannels(result.channels || []);
    } catch (error) {
        console.log('Error loading voice channels:', error);
        // Default voice channel
        renderVoiceChannels([
            { id: 'general-voice', name: 'General Voice', users: [] }
        ]);
    }
}

// Render voice channels
function renderVoiceChannels(channels) {
    const container = document.getElementById('voiceChannelList');
    if (!container) return;
    
    if (channels.length === 0) {
        container.innerHTML = '<p class="empty-message">Brak kanałów głosowych</p>';
        return;
    }
    
    container.innerHTML = channels.map(channel => `
        <div class="voice-channel-item ${currentVoiceChannel === channel.id ? 'active' : ''}" onclick="joinVoiceChannel('${channel.id}')">
            <span class="voice-channel-icon">🔊</span>
            <span class="voice-channel-name">${channel.name}</span>
            <span class="voice-channel-users">${channel.users?.length || 0}</span>
        </div>
    `).join('');
}

// Join voice channel
async function joinVoiceChannel(channelId) {
    if (!AppState.currentServer) {
        alert('Wybierz serwer');
        return;
    }
    
    try {
        const result = await API.voice.joinChannel(AppState.currentServer.id, channelId);
        currentVoiceChannel = channelId;
        alert('Dołączyłeś do kanału głosowego!');
        loadVoiceChannels();
        showVoiceCall();
    } catch (error) {
        alert(error.message || 'Błąd dołączania do kanału głosowego');
    }
}

// Leave voice channel
async function leaveVoiceChannel() {
    if (!AppState.currentServer || !currentVoiceChannel) return;
    
    try {
        await API.voice.leaveChannel(AppState.currentServer.id, currentVoiceChannel);
        currentVoiceChannel = null;
        closeVoiceCall();
        loadVoiceChannels();
    } catch (error) {
        console.error('Error leaving voice channel:', error);
    }
}

// Update server header to include invite button
const originalSelectServer = selectServer;
selectServer = async function(server) {
    originalSelectServer(server);
    loadVoiceChannels();
};

// Message handling
let messagePollInterval = null;

function startMessagePolling() {
    if (messagePollInterval) clearInterval(messagePollInterval);
    
    messagePollInterval = setInterval(() => {
        if (AppState.currentChannel) {
            loadMessages();
        }
    }, 3000);
}

async function loadMessages() {
    if (!AppState.currentChannel) return;
    
    try {
        const result = await API.chat.getMessages(AppState.currentChannel.id);
        renderMessages(result.messages || []);
    } catch (error) {
        console.log('No messages or error');
    }
}

function renderMessages(messages) {
    const container = document.getElementById('chatMessages');
    const currentUsername = AppState.currentUser?.username;
    
    container.innerHTML = messages.map(msg => {
        const isSent = msg.sender === currentUsername;
        const time = new Date(msg.createdAt).toLocaleTimeString('pl-PL', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        return `
            <div class="message ${isSent ? 'sent' : 'received'}">
                ${!isSent ? `<div class="username">${msg.sender}</div>` : ''}
                <div class="text">${escapeHtml(msg.text)}</div>
                <span class="timestamp">${time}</span>
            </div>
        `;
    }).join('');
    
    container.scrollTop = container.scrollHeight;
}

async function sendMessage() {
    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    
    if (!text || !AppState.currentChannel) return;
    
    try {
        await API.chat.sendMessage(AppState.currentChannel.id, text);
        input.value = '';
        loadMessages();
    } catch (error) {
        console.error('Send message error:', error);
    }
}

function handleEnter(e) {
    if (e.key === 'Enter') {
        sendMessage();
    }
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('ODS Chat', { body: message });
    }
}

// Download modal
function closeDownloadModal() {
    document.getElementById('downloadModal').classList.add('hidden');
}

// Export for use in other files
window.AppState = AppState;
window.showLogin = showLogin;
window.showRegister = showRegister;
window.showChatApp = showChatApp;
window.handleLogin = handleLogin;
window.handleRegister = handleRegister;
window.loginWithExternalAPI = loginWithExternalAPI;
window.logout = logout;
window.showCreateServer = showCreateServer;
window.closeCreateServer = closeCreateServer;
window.handleCreateServer = handleCreateServer;
window.selectServer = selectServer;
window.selectChannel = selectChannel;
window.showSettings = showSettings;
window.closeSettings = closeSettings;
window.showSettingsTab = showSettingsTab;
window.changeTheme = changeTheme;
window.changeFontSize = changeFontSize;
window.saveSettings = saveSettings;
window.showVideoCall = showVideoCall;
window.showAudioCall = showAudioCall;
window.closeVideoCall = closeVideoCall;
window.toggleMute = toggleMute;
window.toggleVideo = toggleVideo;
window.shareScreen = shareScreen;
window.endCall = endCall;
window.showMembers = showMembers;
window.showHome = showHome;
window.handleEnter = handleEnter;
window.sendMessage = sendMessage;
window.closeDownloadModal = closeDownloadModal;
