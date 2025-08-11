// --- Call Functionality ---
let currentCall = {
    state: 'none', // 'none', 'outgoing', 'incoming', 'active'
    participant: null,
    startTime: null,
    timer: null,
    elapsedTime: 0,
    // Call control states
    isMuted: false,
    isVideoOn: true,
    isScreenSharing: false,
    // Camera and streaming
    localStream: null,
    remoteStream: null,
    localVideo: null,
    remoteVideo: null
};

// Camera and media functions
async function requestCameraPermission() {
    try {
        const constraints = {
            video: true,
            audio: true
        };
        
        // Request permission
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        
        // Stop the test stream immediately after getting permission
        stream.getTracks().forEach(track => track.stop());
        
        console.log('Camera permission granted');
        return true;
    } catch (error) {
        console.error('Camera permission denied:', error);
        showCallNotification('Camera access denied. Please allow camera access in browser settings.', 'error');
        return false;
    }
}

async function initializeCamera() {
    try {
        // Check if browser supports getUserMedia
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('Browser does not support camera access');
        }
        
        const constraints = {
            video: {
                width: { ideal: 1280, max: 1920 },
                height: { ideal: 720, max: 1080 },
                facingMode: 'user'
            },
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            }
        };
        
        currentCall.localStream = await navigator.mediaDevices.getUserMedia(constraints);
        console.log('Camera initialized successfully');
        showCallNotification('Camera ready', 'success');
        return currentCall.localStream;
    } catch (error) {
        console.error('Error accessing camera:', error);
        
        let errorMessage = 'Unable to access camera';
        if (error.name === 'NotAllowedError') {
            errorMessage = 'Camera access denied. Please allow camera access and try again.';
        } else if (error.name === 'NotFoundError') {
            errorMessage = 'No camera found. Please connect a camera and try again.';
        } else if (error.name === 'NotReadableError') {
            errorMessage = 'Camera is being used by another application.';
        }
        
        showCallNotification(errorMessage, 'error');
        return null;
    }
}

async function stopCamera() {
    if (currentCall.localStream) {
        currentCall.localStream.getTracks().forEach(track => {
            track.stop();
        });
        currentCall.localStream = null;
        console.log('Camera stopped');
    }
}

function setupVideoElements() {
    // Create local video element if not exists
    if (!currentCall.localVideo) {
        currentCall.localVideo = document.createElement('video');
        currentCall.localVideo.id = 'localVideo';
        currentCall.localVideo.autoplay = true;
        currentCall.localVideo.muted = true; // Mute local video to prevent feedback
        currentCall.localVideo.playsInline = true;
        currentCall.localVideo.className = 'local-video';
    }
    
    // Create remote video element if not exists
    if (!currentCall.remoteVideo) {
        currentCall.remoteVideo = document.createElement('video');
        currentCall.remoteVideo.id = 'remoteVideo';
        currentCall.remoteVideo.autoplay = true;
        currentCall.remoteVideo.playsInline = true;
        currentCall.remoteVideo.className = 'remote-video';
    }
}

async function startVideoStream() {
    try {
        setupVideoElements();
        
        const stream = await initializeCamera();
        if (stream) {
            currentCall.localVideo.srcObject = stream;
            
            // Add video elements to the call interface
            const callInterface = document.querySelector('.call-interface');
            if (callInterface && !document.getElementById('localVideo')) {
                callInterface.appendChild(currentCall.localVideo);
                callInterface.appendChild(currentCall.remoteVideo);
            }
            
            showCallNotification('Camera started', 'success');
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error starting video stream:', error);
        showCallNotification('Failed to start camera', 'error');
        return false;
    }
}

function stopVideoStream() {
    if (currentCall.localVideo) {
        currentCall.localVideo.srcObject = null;
    }
    if (currentCall.remoteVideo) {
        currentCall.remoteVideo.srcObject = null;
    }
    
    // Remove video elements from DOM
    const localVideoElement = document.getElementById('localVideo');
    const remoteVideoElement = document.getElementById('remoteVideo');
    
    if (localVideoElement) localVideoElement.remove();
    if (remoteVideoElement) remoteVideoElement.remove();
    
    stopCamera();
    showCallNotification('Camera stopped', 'info');
}

function toggleVideo() {
    currentCall.isVideoOn = !currentCall.isVideoOn;
    console.log('Camera', currentCall.isVideoOn ? 'enabled' : 'disabled');
    
    if (currentCall.localStream) {
        const videoTrack = currentCall.localStream.getVideoTracks()[0];
        if (videoTrack) {
            videoTrack.enabled = currentCall.isVideoOn;
        }
    }
    
    // Show/hide local video element
    if (currentCall.localVideo) {
        currentCall.localVideo.style.display = currentCall.isVideoOn ? 'block' : 'none';
    }
    
    // Update button visual state
    updateCallControlButtons();
    
    // Show notification
    showCallNotification(
        currentCall.isVideoOn ? 'Camera enabled' : 'Camera disabled',
        currentCall.isVideoOn ? 'success' : 'error'
    );
}

// Call Functions
function startVoiceCall() {
    console.log('Starting voice call...');
    const participant = getCurrentChatParticipant();
    if (participant) {
        currentCall = {
            state: 'outgoing',
            participant: participant,
            startTime: new Date(),
            timer: null,
            elapsedTime: 0,
            type: 'voice',
            isMuted: false,
            isVideoOn: false, // Voice call - no video
            isScreenSharing: false,
            localStream: null,
            remoteStream: null,
            localVideo: null,
            remoteVideo: null
        };
        
        showCallOverlay();
        renderCallScreen();
        
        // Simulate call being answered after 3 seconds
        setTimeout(() => {
            if (currentCall.state === 'outgoing') {
                answerCall();
            }
        }, 3000);
    } else {
        showCallNotification('Không thể xác định người gọi', 'error');
    }
}

function startVideoCall() {
    console.log('Starting video call...');
    const participant = getCurrentChatParticipant();
    if (participant) {
        currentCall = {
            state: 'outgoing',
            participant: participant,
            startTime: new Date(),
            timer: null,
            elapsedTime: 0,
            type: 'video',
            isMuted: false,
            isVideoOn: true, // Video call - camera enabled
            isScreenSharing: false,
            localStream: null,
            remoteStream: null,
            localVideo: null,
            remoteVideo: null
        };
        
        // Start camera before showing interface
        startVideoStream().then(() => {
            showCallOverlay();
            renderCallScreen();
        });
        
        // Simulate call being answered after 3 seconds
        setTimeout(() => {
            if (currentCall.state === 'outgoing') {
                answerCall();
            }
        }, 3000);
    } else {
        showCallNotification('Không thể xác định người gọi', 'error');
    }
}

function getCurrentChatParticipant() {
    // Try to get participant info from current chat header
    const chatHeader = document.querySelector('.chat-header h3, .chat-header .text-lg, .chat-participant-name');
    const chatAvatar = document.querySelector('.chat-header img, .chat-avatar, .participant-avatar');
    
    if (chatHeader && chatAvatar) {
        return {
            name: chatHeader.textContent.trim(),
            avatar: chatAvatar.src
        };
    }
    
    // Fallback: try to get from selected contact in contact list
    const selectedContact = document.querySelector('.contact-item.selected, .contact-item.active');
    if (selectedContact) {
        const nameElement = selectedContact.querySelector('.contact-name, .font-semibold');
        const avatarElement = selectedContact.querySelector('img');
        
        if (nameElement && avatarElement) {
            return {
                name: nameElement.textContent.trim(),
                avatar: avatarElement.src
            };
        }
    }
    
    // Final fallback: demo data with user info
    return {
        name: 'Alex Starr',
        avatar: 'https://placehold.co/128x128/8A2BE2/FFFFFF?text=A'
    };
}

function showCallOverlay() {
    const overlay = document.getElementById('call-overlay');
    if (overlay) {
        overlay.classList.remove('hidden');
    }
}

function hideCallOverlay() {
    const overlay = document.getElementById('call-overlay');
    if (overlay) {
        overlay.classList.add('hidden');
    }
}

function answerCall() {
    console.log('Answering call...');
    currentCall.state = 'active';
    currentCall.startTime = new Date();
    currentCall.elapsedTime = 0;
    
    // Start call timer
    currentCall.timer = setInterval(() => {
        currentCall.elapsedTime++;
        updateCallTimer();
    }, 1000);
}

function endCall() {
    console.log('Ending call...');
    if (currentCall.timer) {
        clearInterval(currentCall.timer);
    }
    
    // Stop camera and clean up media
    stopVideoStream();
    
    // Reset call state
    currentCall = {
        state: 'none',
        participant: null,
        startTime: null,
        timer: null,
        elapsedTime: 0,
        isMuted: false,
        isVideoOn: true,
        isScreenSharing: false,
        localStream: null,
        remoteStream: null,
        localVideo: null,
        remoteVideo: null
    };
    
    hideCallOverlay();
}

function updateCallTimer() {
    const timerElement = document.querySelector('.call-timer');
    if (timerElement) {
        timerElement.textContent = formatCallTime(currentCall.elapsedTime);
    }
}

function formatCallTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
        return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
}

function renderCallScreen() {
    const container = document.getElementById('call-container');
    if (!container) return;

    const callHTML = generateCallHTML();
    container.innerHTML = callHTML;
}

function generateCallHTML() {
    switch (currentCall.state) {
        case 'outgoing':
            return renderOutgoingCall();
        case 'incoming':
            return renderIncomingCall();
        case 'active':
            return renderActiveCall();
        default:
            return '<div>No active call</div>';
    }
}

function renderOutgoingCall() {
    return `
        <div class="flex flex-col items-center justify-center h-full text-white">
            <img src="${currentCall.participant.avatar}" alt="${currentCall.participant.name}" 
                 class="w-32 h-32 rounded-full mb-8 pulsing-avatar">
            <h1 class="text-4xl font-bold">${currentCall.participant.name}</h1>
            <p class="text-xl text-gray-300 mb-12">Đang gọi...</p>
            <div class="flex gap-8">
                <button onclick="endCall()" class="call-button w-16 h-16 bg-red-600 rounded-full flex items-center justify-center hover:bg-red-700 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;
}

function renderIncomingCall() {
    return `
        <div class="flex flex-col items-center justify-center h-full text-white">
            <img src="${currentCall.participant.avatar}" alt="${currentCall.participant.name}" 
                 class="w-32 h-32 rounded-full mb-8 pulsing-avatar">
            <h1 class="text-4xl font-bold">${currentCall.participant.name}</h1>
            <p class="text-xl text-gray-300 mb-12">Cuộc gọi đến...</p>
            <div class="flex gap-8">
                <button onclick="endCall()" class="call-button w-16 h-16 bg-red-600 rounded-full flex items-center justify-center hover:bg-red-700 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                    </svg>
                </button>
                <button onclick="answerCall()" class="call-button w-16 h-16 bg-green-600 rounded-full flex items-center justify-center hover:bg-green-700 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;
}

function renderActiveCall() {
    if (currentCall.type === 'voice') {
        return `
            <div class="flex flex-col items-center justify-center h-full text-white relative">
                <img src="${currentCall.participant.avatar}" alt="${currentCall.participant.name}" 
                     class="w-32 h-32 rounded-full mb-8">
                <h1 class="text-4xl font-bold mb-4">${currentCall.participant.name}</h1>
                <div class="call-timer text-xl text-gray-300 mb-12">00:00</div>
                <div class="flex gap-4" style="position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%); z-index: 1001;">
                    <button onclick="toggleMute()" class="call-button control-button w-12 h-12 rounded-full flex items-center justify-center transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 1v6m0 6v6"/>
                            <circle cx="12" cy="12" r="4"/>
                        </svg>
                    </button>
                    <button onclick="endCall()" class="call-button w-12 h-12 bg-red-600 rounded-full flex items-center justify-center hover:bg-red-700 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                        </svg>
                    </button>
                    <button onclick="addParticipant()" class="call-button control-button w-12 h-12 rounded-full flex items-center justify-center transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                            <circle cx="8.5" cy="7" r="4"/>
                            <line x1="20" y1="8" x2="20" y2="14"/>
                            <line x1="23" y1="11" x2="17" y2="11"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    } else {
        // Video call
        return `
            <div class="flex flex-col items-center justify-center h-full text-white relative">
                <img src="${currentCall.participant.avatar}" alt="${currentCall.participant.name}" 
                     class="w-32 h-32 rounded-full mb-8">
                <h1 class="text-4xl font-bold mb-4">${currentCall.participant.name}</h1>
                <div class="call-timer text-xl text-gray-300 mb-12">00:00</div>
                <div class="flex gap-4" style="position: fixed; bottom: 80px; left: 48%; transform: translateX(-50%); z-index: 1001;">
                    <button onclick="toggleMute()" class="call-button control-button w-12 h-12 rounded-full flex items-center justify-center transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 1v6m0 6v6"/>
                            <circle cx="12" cy="12" r="4"/>
                        </svg>
                    </button>
                    <button onclick="toggleVideo()" class="call-button control-button w-12 h-12 rounded-full flex items-center justify-center transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="23 7 16 12 23 17 23 7"></polygon>
                            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                        </svg>
                    </button>
                    <button onclick="endCall()" class="call-button w-12 h-12 bg-red-600 rounded-full flex items-center justify-center hover:bg-red-700 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                        </svg>
                    </button>
                    <button onclick="addParticipant()" class="call-button control-button w-12 h-12 rounded-full flex items-center justify-center transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                            <circle cx="8.5" cy="7" r="4"/>
                            <line x1="20" y1="8" x2="20" y2="14"/>
                            <line x1="23" y1="11" x2="17" y2="11"/>
                        </svg>
                    </button>
                    <button onclick="shareScreen()" class="call-button control-button w-12 h-12 rounded-full flex items-center justify-center transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="2" y="4" width="20" height="12" rx="2" ry="2"/>
                            <line x1="2" y1="20" x2="22" y2="20"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }
}

// Call control functions
function toggleMute() {
    currentCall.isMuted = !currentCall.isMuted;
    console.log('Microphone', currentCall.isMuted ? 'muted' : 'unmuted');
    
    // Mute/unmute audio track if available
    if (currentCall.localStream) {
        const audioTrack = currentCall.localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = !currentCall.isMuted;
        }
    }
    
    // Update button visual state
    updateCallControlButtons();
    
    // Show notification
    showCallNotification(
        currentCall.isMuted ? 'Microphone muted' : 'Microphone unmuted',
        currentCall.isMuted ? 'error' : 'success'
    );
}

function addParticipant() {
    console.log('Add participant to call');
    showCallNotification('Add participant feature coming soon!', 'info');
}

function shareScreen() {
    currentCall.isScreenSharing = !currentCall.isScreenSharing;
    console.log('Screen sharing', currentCall.isScreenSharing ? 'started' : 'stopped');
    
    // Update button visual state
    updateCallControlButtons();
    
    // Show notification
    showCallNotification(
        currentCall.isScreenSharing ? 'Screen sharing started' : 'Screen sharing stopped',
        currentCall.isScreenSharing ? 'success' : 'info'
    );
}

function updateCallControlButtons() {
    // Update mute button
    const muteBtn = document.querySelector('[onclick="toggleMute()"]');
    if (muteBtn) {
        if (currentCall.isMuted) {
            muteBtn.classList.add('muted-state');
            muteBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                    <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"></path>
                    <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"></path>
                    <line x1="12" y1="19" x2="12" y2="23"></line>
                    <line x1="8" y1="23" x2="16" y2="23"></line>
                </svg>
            `;
        } else {
            muteBtn.classList.remove('muted-state');
            muteBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 1v6m0 6v6"/>
                    <circle cx="12" cy="12" r="4"/>
                </svg>
            `;
        }
    }
    
    // Update video button
    const videoBtn = document.querySelector('[onclick="toggleVideo()"]');
    if (videoBtn) {
        if (!currentCall.isVideoOn) {
            videoBtn.classList.add('video-off-state');
            videoBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                    <path d="M10.54 5.54L2 14l8 8 8.54-8.54M15 5l5 5-5 5"></path>
                    <rect x="2" y="5" width="13" height="10" rx="2" ry="2"></rect>
                </svg>
            `;
        } else {
            videoBtn.classList.remove('video-off-state');
            videoBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="23 7 16 12 23 17 23 7"></polygon>
                    <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                </svg>
            `;
        }
    }
    
    // Update screen share button
    const shareBtn = document.querySelector('[onclick="shareScreen()"]');
    if (shareBtn) {
        if (currentCall.isScreenSharing) {
            shareBtn.classList.add('sharing-state');
        } else {
            shareBtn.classList.remove('sharing-state');
        }
    }
}

function showCallNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `call-notification ${type} fixed top-4 right-4 z-50 p-3 rounded-lg shadow-lg backdrop-blur-md`;
    
    // Set background color based on type
    const bgColors = {
        success: 'bg-green-600/80',
        error: 'bg-red-600/80',
        info: 'bg-blue-600/80'
    };
    
    notification.classList.add(bgColors[type] || bgColors.info);
    notification.innerHTML = `
        <div class="flex items-center gap-2 text-white">
            <span class="text-sm font-medium">${message}</span>
        </div>
    `;
    
    // Add to document
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 3000);
}

// Make call functions available globally
window.startVoiceCall = startVoiceCall;
window.startVideoCall = startVideoCall;
window.answerCall = answerCall;
window.endCall = endCall;
window.toggleMute = toggleMute;
window.toggleVideo = toggleVideo;
window.addParticipant = addParticipant;
window.shareScreen = shareScreen;

// User interface functions
window.toggleUserMenu = function() {
    const userMenu = document.getElementById('userMenu');
    if (userMenu) {
        userMenu.classList.toggle('hidden');
    }
};

window.handleLogout = function() {
    console.log('Logging out...');
    // Add logout logic here
    window.location.href = '/pages/login.html';
};

// Initialize cosmic background on page load
document.addEventListener('DOMContentLoaded', function() {
    initCosmicBackground();
});

function initCosmicBackground() {
    const canvas = document.getElementById('cosmic-bg');
    if (!canvas || typeof THREE === 'undefined') return;
    
    try {
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true });
        
        renderer.setSize(window.innerWidth, window.innerHeight);
        
        // Create stars
        const starsGeometry = new THREE.BufferGeometry();
        const starsMaterial = new THREE.PointsMaterial({ color: 0xFFFFFF, size: 1 });
        
        const starsVertices = [];
        for (let i = 0; i < 10000; i++) {
            const x = (Math.random() - 0.5) * 2000;
            const y = (Math.random() - 0.5) * 2000;
            const z = (Math.random() - 0.5) * 2000;
            starsVertices.push(x, y, z);
        }
        
        starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));
        const stars = new THREE.Points(starsGeometry, starsMaterial);
        scene.add(stars);
        
        camera.position.z = 1;
        
        function animate() {
            requestAnimationFrame(animate);
            stars.rotation.x += 0.0005;
            stars.rotation.y += 0.0005;
            renderer.render(scene, camera);
        }
        
        animate();
        
        // Handle window resize
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    } catch (error) {
        console.log('Three.js not loaded, skipping cosmic background');
    }
}
