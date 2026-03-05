/**
 * ODS Chat - WebRTC Video/Audio Calling System
 * Stworzone przez Karol Kopec 6 es sp11 Bialystok
 */

const WebRTC = {
    // WebRTC configuration
    config: {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' }
        ]
    },
    
    // Call state
    callState: {
        isInCall: false,
        isMuted: false,
        isVideoOff: false,
        isScreenSharing: false,
        currentCallId: null,
        localStream: null,
        remoteStreams: new Map(),
        peerConnections: new Map()
    },

    // Initialize WebRTC
    async init() {
        console.log('WebRTC: Inicjalizacja systemu połączeń');
    },

    /**
     * Request camera and microphone access
     */
    async requestMediaAccess(video = true, audio = true) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: video ? {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: 'user'
                } : false,
                audio: audio ? {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                } : false
            });
            
            this.callState.localStream = stream;
            console.log('WebRTC: Dostęp do mediów uzyskany');
            return stream;
        } catch (error) {
            console.error('WebRTC: Błąd dostępu do mediów:', error);
            throw new Error('Nie można uzyskać dostępu do kamery/mikrofonu');
        }
    },

    /**
     * Create peer connection
     */
    createPeerConnection(peerId) {
        const pc = new RTCPeerConnection(this.config);
        
        // Add local stream tracks
        if (this.callState.localStream) {
            this.callState.localStream.getTracks().forEach(track => {
                pc.addTrack(track, this.callState.localStream);
            });
        }
        
        // Handle incoming tracks
        pc.ontrack = (event) => {
            console.log('WebRTC: Otrzymano strumień od:', peerId);
            this.callState.remoteStreams.set(peerId, event.streams[0]);
            this.onRemoteStream(peerId, event.streams[0]);
        };
        
        // Handle ICE candidates
        pc.onicecandidate = (event) => {
            if (event.candidate) {
                this.onIceCandidate(peerId, event.candidate);
            }
        };
        
        // Handle connection state changes
        pc.onconnectionstatechange = () => {
            console.log('WebRTC: Stan połączenia z', peerId, ':', pc.connectionState);
            this.onConnectionStateChange(peerId, pc.connectionState);
        };
        
        this.callState.peerConnections.set(peerId, pc);
        return pc;
    },

    /**
     * Create call offer
     */
    async createOffer(peerId) {
        const pc = this.callState.peerConnections.get(peerId);
        if (!pc) {
            throw new Error('Brak połączenia z:', peerId);
        }
        
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        return offer;
    },

    /**
     * Handle incoming offer
     */
    async handleOffer(peerId, offer) {
        let pc = this.callState.peerConnections.get(peerId);
        if (!pc) {
            pc = this.createPeerConnection(peerId);
        }
        
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        return answer;
    },

    /**
     * Handle incoming answer
     */
    async handleAnswer(peerId, answer) {
        const pc = this.callState.peerConnections.get(peerId);
        if (!pc) {
            throw new Error('Brak połączenia z:', peerId);
        }
        
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
    },

    /**
     * Add ICE candidate
     */
    async addIceCandidate(peerId, candidate) {
        const pc = this.callState.peerConnections.get(peerId);
        if (!pc) {
            console.warn('WebRTC: Brak połączenia dla ICE:', peerId);
            return;
        }
        
        try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (error) {
            console.error('WebRTC: Błąd dodawania ICE:', error);
        }
    },

    /**
     * Start a call
     */
    async startCall(callType = 'video') {
        try {
            // Request media access
            await this.requestMediaAccess(
                callType === 'video',
                callType === 'audio' || callType === 'video'
            );
            
            // Update UI
            this.onCallStarted(callType);
            
            return true;
        } catch (error) {
            console.error('WebRTC: Błąd rozpoczynania rozmowy:', error);
            throw error;
        }
    },

    /**
     * End current call
     */
    endCall() {
        // Stop local stream
        if (this.callState.localStream) {
            this.callState.localStream.getTracks().forEach(track => track.stop());
            this.callState.localStream = null;
        }
        
        // Close all peer connections
        this.callState.peerConnections.forEach((pc, peerId) => {
            pc.close();
            this.callState.remoteStreams.delete(peerId);
        });
        this.callState.peerConnections.clear();
        
        // Reset state
        this.callState.isInCall = false;
        this.callState.isMuted = false;
        this.callState.isVideoOff = false;
        this.callState.isScreenSharing = false;
        this.callState.currentCallId = null;
        
        // Update UI
        this.onCallEnded();
    },

    /**
     * Toggle mute
     */
    toggleMute() {
        if (this.callState.localStream) {
            const audioTrack = this.callState.localStream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                this.callState.isMuted = !audioTrack.enabled;
                this.onMuteToggle(this.callState.isMuted);
                return this.callState.isMuted;
            }
        }
        return false;
    },

    /**
     * Toggle video
     */
    toggleVideo() {
        if (this.callState.localStream) {
            const videoTrack = this.callState.localStream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                this.callState.isVideoOff = !videoTrack.enabled;
                this.onVideoToggle(this.callState.isVideoOff);
                return this.callState.isVideoOff;
            }
        }
        return false;
    },

    /**
     * Start screen sharing
     */
    async startScreenShare() {
        try {
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    cursor: 'always'
                },
                audio: false
            });
            
            // Replace video track
            const videoTrack = screenStream.getVideoTracks()[0];
            const pc = this.callState.peerConnections.values().next().value;
            
            if (pc) {
                const sender = pc.getSenders().find(s => s.track?.kind === 'video');
                if (sender) {
                    await sender.replaceTrack(videoTrack);
                }
            }
            
            // Handle screen share stop
            videoTrack.onended = () => {
                this.stopScreenShare();
            };
            
            this.callState.isScreenSharing = true;
            this.onScreenShareStart();
            
            return screenStream;
        } catch (error) {
            console.error('WebRTC: Błąd udostępniania ekranu:', error);
            throw error;
        }
    },

    /**
     * Stop screen sharing
     */
    async stopScreenShare() {
        if (this.callState.localStream) {
            const videoTrack = this.callState.localStream.getVideoTracks()[0];
            const pc = this.callState.peerConnections.values().next().value;
            
            if (pc && videoTrack) {
                const sender = pc.getSenders().find(s => s.track?.kind === 'video');
                if (sender) {
                    await sender.replaceTrack(videoTrack);
                }
            }
        }
        
        this.callState.isScreenSharing = false;
        this.onScreenShareStop();
    },

    /**
     * Get local stream
     */
    getLocalStream() {
        return this.callState.localStream;
    },

    /**
     * Get remote stream by peer ID
     */
    getRemoteStream(peerId) {
        return this.callState.remoteStreams.get(peerId);
    },

    /**
     * Check if in call
     */
    isInCall() {
        return this.callState.isInCall;
    },

    /**
     * Get call state
     */
    getCallState() {
        return {
            isInCall: this.callState.isInCall,
            isMuted: this.callState.isMuted,
            isVideoOff: this.callState.isVideoOff,
            isScreenSharing: this.callState.isScreenSharing,
            currentCallId: this.callState.currentCallId
        };
    },

    // Event handlers (can be overridden)
    onRemoteStream(peerId, stream) {
        console.log('WebRTC: Nowy strumień od', peerId);
    },

    onIceCandidate(peerId, candidate) {
        console.log('WebRTC: Nowy ICE candidate dla', peerId);
    },

    onConnectionStateChange(peerId, state) {
        console.log('WebRTC: Zmiana stanu połączenia z', peerId, ':', state);
    },

    onCallStarted(callType) {
        console.log('WebRTC: Rozmowa rozpoczęta (typ:', callType + ')');
    },

    onCallEnded() {
        console.log('WebRTC: Rozmowa zakończona');
    },

    onMuteToggle(isMuted) {
        console.log('WebRTC: Wyciszenie:', isMuted);
    },

    onVideoToggle(isVideoOff) {
        console.log('WebRTC: Wyłączono wideo:', isVideoOff);
    },

    onScreenShareStart() {
        console.log('WebRTC: Udostępnianie ekranu rozpoczęte');
    },

    onScreenShareStop() {
        console.log('WebRTC: Udostępnianie ekranu zakończone');
    },

    // ==================== VOICE CALL TO USER (Telefon internetowy) ====================

    /**
     * Start voice call to a specific user (telefon internetowy)
     */
    async startVoiceCallToUser(targetUsername) {
        try {
            console.log('WebRTC: Rozmowa głosowa do użytkownika', targetUsername);
            
            // Request audio only (no video)
            await this.requestMediaAccess(false, true);
            
            // Set call state
            this.callState.isInCall = true;
            this.callState.currentCallId = `call-${Date.now()}`;
            
            // Notify UI
            this.onCallStarted('voice');
            
            // Show voice call modal if exists
            const voiceModal = document.getElementById('voiceCallModal');
            if (voiceModal) {
                voiceModal.classList.remove('hidden');
                const statusEl = document.getElementById('voiceCallStatus');
                if (statusEl) {
                    statusEl.textContent = `Rozmowa z ${targetUsername}`;
                }
            }
            
            return {
                success: true,
                callId: this.callState.currentCallId,
                target: targetUsername,
                type: 'voice'
            };
        } catch (error) {
            console.error('WebRTC: Błąd rozpoczynania rozmowy głosowej:', error);
            throw error;
        }
    },

    /**
     * Start video call to a specific user
     */
    async startVideoCallToUser(targetUsername) {
        try {
            console.log('WebRTC: Rozmowa wideo do użytkownika', targetUsername);
            
            // Request both video and audio
            await this.requestMediaAccess(true, true);
            
            // Set call state
            this.callState.isInCall = true;
            this.callState.currentCallId = `call-${Date.now()}`;
            
            // Notify UI
            this.onCallStarted('video');
            
            return {
                success: true,
                callId: this.callState.currentCallId,
                target: targetUsername,
                type: 'video'
            };
        } catch (error) {
            console.error('WebRTC: Błąd rozpoczynania rozmowy wideo:', error);
            throw error;
        }
    },

    /**
     * Quick call - start voice call directly
     */
    async startCall(type = 'audio') {
        try {
            console.log('WebRTC: Rozmowa - typ:', type);
            
            await this.requestMediaAccess(
                type === 'video',
                true
            );
            
            this.callState.isInCall = true;
            this.callState.currentCallId = `call-${Date.now()}`;
            
            this.onCallStarted(type);
            
            return true;
        } catch (error) {
            console.error('WebRTC: Błąd rozpoczynania rozmowy:', error);
            throw error;
        }
    },

    /**
     * Toggle between audio and video call
     */
    async toggleCallType() {
        if (!this.callState.isInCall) return;
        
        // Stop current stream
        if (this.callState.localStream) {
            this.callState.localStream.getTracks().forEach(track => track.stop());
        }
        
        // Toggle video
        const currentVideoState = this.callState.isVideoOff;
        
        await this.requestMediaAccess(!currentVideoState, true);
        
        this.callState.isVideoOff = currentVideoState;
        
        return !currentVideoState;
    }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    WebRTC.init();
});

// Export for use in other modules
window.WebRTC = WebRTC;
