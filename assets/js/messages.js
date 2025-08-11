// --- Enhanced Call Functionality ---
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
    remoteVideo: null,
    // Enhanced features
    callQuality: 'HD',
    networkStatus: 'good',
    isRecording: false,
    callHistory: []
};

// Enhanced chat functionality
let chatState = {
    messages: [],
    typingIndicators: new Set(),
    lastSeen: {},
    isOnline: true,
    currentChatId: null
};

// Message storage and management
function addMessage(message) {
    const messageObj = {
        id: Date.now(),
        sender: message.sender || 'user',
        content: message.content,
        timestamp: new Date(),
        type: message.type || 'text',
        status: 'sent'
    };
    
    chatState.messages.push(messageObj);
    renderMessage(messageObj);
    scrollToBottom();
    
    // Auto-reply simulation for demo
    if (message.sender === 'user') {
        setTimeout(() => {
            simulateReply();
        }, Math.random() * 2000 + 1000);
    }
}

function renderMessage(message) {
    const chatContainer = document.querySelector('.flex-1.p-4.space-y-4.overflow-y-auto');
    if (!chatContainer) return;
    
    const isUser = message.sender === 'user';
    const messageElement = document.createElement('div');
    messageElement.className = `flex items-start gap-3 ${isUser ? 'justify-end' : ''}`;
    messageElement.innerHTML = `
        ${!isUser ? `<img src="${currentCall.participant?.avatar || 'https://placehold.co/32x32/8A2BE2/FFFFFF?text=C'}" alt="Avatar" class="w-8 h-8 rounded-full"/>` : ''}
        <div class="${isUser ? 'bg-indigo-600' : 'bg-gray-700/50'} p-3 rounded-lg ${isUser ? 'rounded-br-none' : 'rounded-tl-none'} max-w-xs md:max-w-md">
            <p>${message.content}</p>
            <div class="text-xs text-gray-300 mt-1 opacity-70">${formatTime(message.timestamp)}</div>
        </div>
        ${isUser ? `<img src="https://placehold.co/32x32/4F46E5/FFFFFF?text=A" alt="User Avatar" class="w-8 h-8 rounded-full"/>` : ''}
    `;
    
    chatContainer.appendChild(messageElement);
}

function simulateReply() {
    const replies = [
        'Thật thú vị! Tôi rất thích ý tưởng đó.',
        'Có thể bạn có thể chia sẻ thêm về điều này không?',
        'Tuyệt vời! Hẹn gặp bạn sau nhé.',
        'Cảm ơn bạn đã chia sẻ thông tin này.',
        'Ý kiến rất hay! Tôi sẽ suy nghĩ về nó.'
    ];
    
    const randomReply = replies[Math.floor(Math.random() * replies.length)];
    addMessage({
        sender: 'participant',
        content: randomReply
    });
}

function scrollToBottom() {
    const chatContainer = document.querySelector('.flex-1.p-4.space-y-4.overflow-y-auto');
    if (chatContainer) {
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }
}

function formatTime(date) {
    return date.toLocaleTimeString('vi-VN', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

// Enhanced Camera and media functions
async function requestCameraPermission() {
    try {
        const constraints = {
            video: true,
            audio: true
        };
        
        // Show permission request notification
        showCallNotification('Đang yêu cầu quyền truy cập camera...', 'info');
        
        // Request permission
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        
        // Stop the test stream immediately after getting permission
        stream.getTracks().forEach(track => track.stop());
        
        console.log('Camera permission granted');
        showCallNotification('Quyền truy cập camera đã được cấp!', 'success');
        return true;
    } catch (error) {
        console.error('Camera permission denied:', error);
        const errorMsg = error.name === 'NotAllowedError' ? 
            'Quyền truy cập camera bị từ chối. Vui lòng cho phép trong cài đặt trình duyệt.' :
            'Không thể truy cập camera. Vui lòng kiểm tra thiết bị của bạn.';
        showCallNotification(errorMsg, 'error');
        return false;
    }
}

async function initializeCamera() {
    try {
        // Check if browser supports getUserMedia
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('Browser does not support camera access');
        }
        
        // Enhanced constraints with better quality
        const constraints = {
            video: {
                width: { ideal: 1280, max: 1920 },
                height: { ideal: 720, max: 1080 },
                frameRate: { ideal: 30, max: 60 },
                facingMode: 'user',
                aspectRatio: 16/9
            },
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                sampleRate: 48000
            }
        };
        
        currentCall.localStream = await navigator.mediaDevices.getUserMedia(constraints);
        
        // Update call quality based on stream
        updateCallQuality();
        
        console.log('Camera initialized successfully');
        showCallNotification('Camera đã sẵn sàng - Chất lượng ' + currentCall.callQuality, 'success');
        return currentCall.localStream;
    } catch (error) {
        console.error('Error accessing camera:', error);
        
        let errorMessage = 'Không thể truy cập camera';
        if (error.name === 'NotAllowedError') {
            errorMessage = 'Quyền truy cập camera bị từ chối. Vui lòng cho phép và thử lại.';
        } else if (error.name === 'NotFoundError') {
            errorMessage = 'Không tìm thấy camera. Vui lòng kết nối camera và thử lại.';
        } else if (error.name === 'NotReadableError') {
            errorMessage = 'Camera đang được sử dụng bởi ứng dụng khác.';
        } else if (error.name === 'OverconstrainedError') {
            errorMessage = 'Cài đặt camera không được hỗ trợ. Đang thử cài đặt thấp hơn...';
            // Try with lower constraints
            return await initializeCameraBasic();
        }
        
        showCallNotification(errorMessage, 'error');
        return null;
    }
}

async function initializeCameraBasic() {
    try {
        const basicConstraints = {
            video: { width: 640, height: 480 },
            audio: true
        };
        
        currentCall.localStream = await navigator.mediaDevices.getUserMedia(basicConstraints);
        currentCall.callQuality = 'SD';
        showCallNotification('Camera sẵn sàng - Chất lượng SD', 'success');
        return currentCall.localStream;
    } catch (error) {
        console.error('Even basic camera access failed:', error);
        return null;
    }
}

function updateCallQuality() {
    if (!currentCall.localStream) return;
    
    const videoTrack = currentCall.localStream.getVideoTracks()[0];
    if (videoTrack) {
        const settings = videoTrack.getSettings();
        if (settings.width >= 1280) {
            currentCall.callQuality = 'HD';
        } else if (settings.width >= 720) {
            currentCall.callQuality = 'MD';
        } else {
            currentCall.callQuality = 'SD';
        }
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

// Enhanced video streaming with better UI
async function startVideoStream() {
    try {
        setupVideoElements();
        
        // Show loading state
        showCallNotification('Đang khởi động camera...', 'info');
        
        const stream = await initializeCamera();
        if (stream) {
            currentCall.localVideo.srcObject = stream;
            
            // Enhanced video setup
            currentCall.localVideo.onloadedmetadata = () => {
                console.log('Local video metadata loaded');
                currentCall.localVideo.play().catch(e => console.warn('Local video play failed:', e));
            };
            
            // Add video elements to the call interface with better positioning
            const callInterface = document.querySelector('.call-interface');
            if (callInterface && !document.getElementById('localVideo')) {
                // Create video container
                const videoContainer = document.createElement('div');
                videoContainer.className = 'video-container';
                videoContainer.appendChild(currentCall.localVideo);
                videoContainer.appendChild(currentCall.remoteVideo);
                
                callInterface.appendChild(videoContainer);
            }
            
            // Monitor network quality
            monitorCallQuality();
            
            showCallNotification(`Camera đã sẵn sàng - ${currentCall.callQuality}`, 'success');
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error starting video stream:', error);
        showCallNotification('Không thể khởi động camera', 'error');
        return false;
    }
}

function monitorCallQuality() {
    if (!currentCall.localStream) return;
    
    // Simple network quality monitoring
    const checkQuality = () => {
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (connection) {
            if (connection.effectiveType === '4g') {
                currentCall.networkStatus = 'excellent';
            } else if (connection.effectiveType === '3g') {
                currentCall.networkStatus = 'good';
            } else {
                currentCall.networkStatus = 'poor';
            }
            updateCallQualityIndicator();
        }
    };
    
    checkQuality();
    setInterval(checkQuality, 5000); // Check every 5 seconds
}

function updateCallQualityIndicator() {
    const qualityIndicator = document.querySelector('.call-quality-indicator');
    if (qualityIndicator) {
        const statusColors = {
            excellent: 'text-green-400',
            good: 'text-yellow-400',
            poor: 'text-red-400'
        };
        
        qualityIndicator.className = `call-quality-indicator ${statusColors[currentCall.networkStatus] || 'text-gray-400'}`;
        qualityIndicator.textContent = `${currentCall.callQuality} • ${currentCall.networkStatus}`;
    }
}

function stopVideoStream() {
    try {
        if (currentCall.localVideo) {
            currentCall.localVideo.srcObject = null;
        }
        if (currentCall.remoteVideo) {
            currentCall.remoteVideo.srcObject = null;
        }
        
        // Remove video elements from DOM
        const videoContainer = document.querySelector('.video-container');
        if (videoContainer) {
            videoContainer.remove();
        }
        
        // Also remove individual elements if they exist
        const localVideoElement = document.getElementById('localVideo');
        const remoteVideoElement = document.getElementById('remoteVideo');
        
        if (localVideoElement) localVideoElement.remove();
        if (remoteVideoElement) remoteVideoElement.remove();
        
        stopCamera();
        showCallNotification('Camera đã tắt', 'info');
    } catch (error) {
        console.error('Error stopping video stream:', error);
    }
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

// Enhanced call control functions with better feedback
function toggleMute() {
    currentCall.isMuted = !currentCall.isMuted;
    console.log('Microphone', currentCall.isMuted ? 'muted' : 'unmuted');
    
    // Mute/unmute audio track if available
    if (currentCall.localStream) {
        const audioTrack = currentCall.localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = !currentCall.isMuted;
            
            // Add visual feedback
            if (currentCall.isMuted) {
                document.body.classList.add('microphone-muted');
            } else {
                document.body.classList.remove('microphone-muted');
            }
        }
    }
    
    // Update button visual state
    updateCallControlButtons();
    
    // Enhanced notification with icon
    const muteStatus = currentCall.isMuted ? '🔇 Microphone đã tắt' : '🎤 Microphone đã bật';
    showCallNotification(muteStatus, currentCall.isMuted ? 'warning' : 'success');
    
    // Save to call history
    addCallEvent('mute_toggle', { muted: currentCall.isMuted });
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
    
    // Enhanced visual feedback
    if (currentCall.localVideo) {
        if (currentCall.isVideoOn) {
            currentCall.localVideo.style.display = 'block';
            currentCall.localVideo.style.opacity = '1';
        } else {
            currentCall.localVideo.style.opacity = '0.3';
            // Add "video off" overlay
            addVideoOffOverlay();
        }
    }
    
    // Update button visual state
    updateCallControlButtons();
    
    // Enhanced notification
    const videoStatus = currentCall.isVideoOn ? '📹 Camera đã bật' : '📷 Camera đã tắt';
    showCallNotification(videoStatus, currentCall.isVideoOn ? 'success' : 'warning');
    
    // Save to call history
    addCallEvent('video_toggle', { videoOn: currentCall.isVideoOn });
}

function addVideoOffOverlay() {
    const existingOverlay = document.querySelector('.video-off-overlay');
    if (existingOverlay) return;
    
    const overlay = document.createElement('div');
    overlay.className = 'video-off-overlay';
    overlay.innerHTML = `
        <div class="flex flex-col items-center justify-center h-full text-white bg-gray-800">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="1" y1="1" x2="23" y2="23"></line>
                <path d="M10.54 5.54L2 14l8 8 8.54-8.54M15 5l5 5-5 5"></path>
                <rect x="2" y="5" width="13" height="10" rx="2" ry="2"></rect>
            </svg>
            <p class="mt-4 text-sm">Camera đã tắt</p>
        </div>
    `;
    
    if (currentCall.localVideo) {
        currentCall.localVideo.parentNode.appendChild(overlay);
    }
}

function removeVideoOffOverlay() {
    const overlay = document.querySelector('.video-off-overlay');
    if (overlay) {
        overlay.remove();
    }
}

// Enhanced screen sharing
async function shareScreen() {
    try {
        if (!currentCall.isScreenSharing) {
            // Start screen sharing
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: { 
                    mediaSource: 'screen',
                    width: { max: 1920 },
                    height: { max: 1080 }
                },
                audio: true
            });
            
            currentCall.screenStream = screenStream;
            currentCall.isScreenSharing = true;
            
            // Handle screen share ending
            screenStream.getVideoTracks()[0].addEventListener('ended', () => {
                stopScreenSharing();
            });
            
            showCallNotification('🖥️ Đã bắt đầu chia sẻ màn hình', 'success');
            
        } else {
            // Stop screen sharing
            stopScreenSharing();
        }
        
        // Update button visual state
        updateCallControlButtons();
        
        // Save to call history
        addCallEvent('screen_share', { sharing: currentCall.isScreenSharing });
        
    } catch (error) {
        console.error('Screen sharing error:', error);
        showCallNotification('❌ Không thể chia sẻ màn hình', 'error');
    }
}

function stopScreenSharing() {
    if (currentCall.screenStream) {
        currentCall.screenStream.getTracks().forEach(track => track.stop());
        currentCall.screenStream = null;
    }
    currentCall.isScreenSharing = false;
    showCallNotification('🖥️ Đã dừng chia sẻ màn hình', 'info');
    updateCallControlButtons();
}

function addParticipant() {
    console.log('Add participant to call');
    
    // Enhanced add participant with UI
    const participantModal = createParticipantModal();
    document.body.appendChild(participantModal);
    
    showCallNotification('👥 Tính năng thêm người tham gia sẽ sớm có!', 'info');
    
    // Auto remove modal after 3 seconds
    setTimeout(() => {
        participantModal.remove();
    }, 3000);
}

function createParticipantModal() {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-gray-800 p-6 rounded-lg max-w-md w-full mx-4">
            <h3 class="text-white text-lg font-bold mb-4">Thêm người tham gia</h3>
            <div class="space-y-3">
                <div class="flex items-center gap-3 p-2 hover:bg-gray-700 rounded cursor-pointer">
                    <img src="https://placehold.co/32x32/FF6B6B/FFFFFF?text=G" class="w-8 h-8 rounded-full">
                    <span class="text-white">Galaxy Gazer</span>
                </div>
                <div class="flex items-center gap-3 p-2 hover:bg-gray-700 rounded cursor-pointer">
                    <img src="https://placehold.co/32x32/4ECDC4/FFFFFF?text=S" class="w-8 h-8 rounded-full">
                    <span class="text-white">Starlight</span>
                </div>
            </div>
            <button onclick="this.closest('.fixed').remove()" class="mt-4 w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700">
                Đóng
            </button>
        </div>
    `;
    return modal;
}

// Call history and events
function addCallEvent(eventType, data) {
    const event = {
        type: eventType,
        timestamp: new Date(),
        data: data
    };
    currentCall.callHistory.push(event);
    console.log('Call event:', event);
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

// Enhanced notification system
function showCallNotification(message, type = 'info', duration = 3000) {
    // Create notification element with better styling
    const notification = document.createElement('div');
    const notificationId = 'notification-' + Date.now();
    notification.id = notificationId;
    
    // Enhanced styling based on type
    const typeStyles = {
        success: 'bg-green-600/90 border-green-500/50 text-green-100',
        error: 'bg-red-600/90 border-red-500/50 text-red-100',
        warning: 'bg-yellow-600/90 border-yellow-500/50 text-yellow-100',
        info: 'bg-blue-600/90 border-blue-500/50 text-blue-100'
    };
    
    const icons = {
        success: '✅',
        error: '❌', 
        warning: '⚠️',
        info: 'ℹ️'
    };
    
    notification.className = `call-notification fixed top-4 right-4 z-50 p-4 rounded-xl shadow-2xl backdrop-blur-md border ${typeStyles[type] || typeStyles.info} transform transition-all duration-300 translate-x-full opacity-0`;
    
    notification.innerHTML = `
        <div class="flex items-center gap-3">
            <span class="text-lg">${icons[type] || icons.info}</span>
            <div class="flex-1">
                <span class="text-sm font-medium block">${message}</span>
                <div class="w-full bg-white/20 rounded-full h-1 mt-2">
                    <div class="notification-progress bg-white/60 h-1 rounded-full transition-all duration-${duration}" style="width: 100%"></div>
                </div>
            </div>
            <button onclick="this.parentElement.parentElement.remove()" class="text-white/80 hover:text-white p-1">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>
    `;
    
    // Add to document
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.classList.remove('translate-x-full', 'opacity-0');
    }, 50);
    
    // Animate progress bar
    const progressBar = notification.querySelector('.notification-progress');
    setTimeout(() => {
        progressBar.style.width = '0%';
    }, 100);
    
    // Remove after duration
    setTimeout(() => {
        if (document.getElementById(notificationId)) {
            notification.classList.add('translate-x-full', 'opacity-0');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }
    }, duration);
    
    // Sound notification for important types
    if (type === 'error' || type === 'success') {
        playNotificationSound(type);
    }
}

function playNotificationSound(type) {
    // Simple audio feedback using Web Audio API
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        // Different tones for different notification types
        const frequencies = {
            success: 800,
            error: 300,
            warning: 600,
            info: 500
        };
        
        oscillator.frequency.value = frequencies[type] || frequencies.info;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
        console.log('Audio notification not available:', error);
    }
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

// Initialize enhanced features on page load
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 Enhanced Messages System Initializing...');
    
    // Load current user profile from API
    await loadCurrentUserProfile();
    
    initCosmicBackground();
    setupMessageInput();
    setupKeyboardShortcuts();
    initializeTypingIndicator();
    loadChatHistory();
    
    showCallNotification('✨ Messages System Ready!', 'success');
    console.log('✅ Enhanced Messages System Loaded!');
});

// Load current user profile from API (copied from home.js)
async function loadCurrentUserProfile() {
    console.log('Loading current user profile for messages...');
    try {
        const token = localStorage.getItem('token');
        console.log('Token found:', token ? 'Yes' : 'No');
        
        if (!token) {
            console.log('No token found - using demo data');
            // Use demo data for now
            updateCurrentUserProfile({
                firstName: 'Cosmic',
                lastName: 'Explorer', 
                username: 'cosmicexplorer',
                avatar: 'https://placehold.co/48x48/4F46E5/FFFFFF?text=CE'
            });
            return;
        }
        
        const api = new ApiClient();
        console.log('Making API request to /auth/me');
        const response = await api.request('/auth/me');
        
        console.log('API response:', response);
        
        if (response.success && response.user) {
            console.log('User data received:', response.user);
            updateCurrentUserProfile(response.user);
        } else {
            console.error('API response was not successful:', response);
            // Fallback to demo data
            updateCurrentUserProfile({
                firstName: 'API',
                lastName: 'User',
                username: 'apiuser',
                avatar: 'https://placehold.co/48x48/4F46E5/FFFFFF?text=AU'
            });
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
        // Fallback to demo data
        updateCurrentUserProfile({
            firstName: 'Demo',
            lastName: 'User',
            username: 'demouser', 
            avatar: 'https://placehold.co/48x48/4F46E5/FFFFFF?text=DU'
        });
    }
}

// Update current user profile in UI (copied from home.js)
function updateCurrentUserProfile(user) {
    console.log('Updating messages profile with user:', user);
    
    // Update all instances of "Alex Starr" text
    const allTextElements = document.querySelectorAll('*');
    allTextElements.forEach(element => {
        // Only update text nodes, not input values or other content
        if (element.childNodes.length === 1 && element.firstChild.nodeType === Node.TEXT_NODE) {
            if (element.textContent.trim() === 'Alex Starr') {
                element.textContent = `${user.firstName} ${user.lastName}`;
                console.log('Updated name element:', element);
            }
        }
        
        // Update @alexstarr usernames
        if (element.textContent.trim() === '@alexstarr') {
            element.textContent = `@${user.username}`;
            console.log('Updated username element:', element);
        }
    });
    
    // Update avatar images - more specific approach
    const avatarImages = document.querySelectorAll('img[alt="User Avatar"], img[src*="placehold.co"]');
    avatarImages.forEach(img => {
        if (user.avatar) {
            img.src = user.avatar;
        }
        img.alt = `${user.firstName} ${user.lastName}`;
        console.log('Updated avatar:', img);
    });
    
    // Update input field values
    const usernameInputs = document.querySelectorAll('input[value*="@alexstarr"]');
    usernameInputs.forEach(input => {
        input.value = `@${user.username}`;
        console.log('Updated username input:', input);
    });
    
    // Store current user for chat history
    window.currentMessageUser = user;
}

// Load chat history with user context
function loadChatHistory() {
    const currentUser = window.currentMessageUser || {
        firstName: 'Demo',
        lastName: 'User'
    };
    
    const firstName = currentUser.firstName || 'Bạn';
    
    const sampleMessages = [
        {
            sender: 'participant',
            content: `Chào ${firstName}, bạn có kế hoạch quan sát mưa sao băng Perseid vào cuối tuần này không?`,
            timestamp: new Date(Date.now() - 3600000),
            type: 'text'
        },
        {
            sender: 'user',
            content: 'Chào Cosmo! Chắc chắn rồi, tôi đã chuẩn bị sẵn sàng. Chúng ta có thể gặp nhau ở đài thiên văn không?',
            timestamp: new Date(Date.now() - 1800000),
            type: 'text'
        },
        {
            sender: 'participant',
            content: 'Tuyệt vời! Hẹn gặp bạn ở đó nhé. 🔭✨',
            timestamp: new Date(Date.now() - 900000),
            type: 'text'
        }
    ];
    
    // Clear existing messages first
    const chatContainer = document.querySelector('.flex-1.p-4.space-y-4.overflow-y-auto');
    if (chatContainer) {
        // Keep only static content, remove dynamic messages
        const existingMessages = chatContainer.querySelectorAll('.flex.justify-start, .flex.justify-end');
        existingMessages.forEach(msg => {
            if (msg.querySelector('.bg-indigo-600, .bg-gray-200, .bg-gray-700')) {
                msg.remove();
            }
        });
        
        // Render sample messages
        sampleMessages.forEach(msg => {
            renderMessage(msg);
        });
    }
    
    console.log('📜 Chat history loaded with user:', firstName);
}

// Render message in chat
function renderMessage(message) {
    const chatContainer = document.querySelector('.flex-1.p-4.space-y-4.overflow-y-auto');
    if (!chatContainer) return;
    
    const messageElement = document.createElement('div');
    messageElement.className = `flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4`;
    
    const bubbleClass = message.sender === 'user' 
        ? 'bg-indigo-600 text-white' 
        : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white';
    
    messageElement.innerHTML = `
        <div class="max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${bubbleClass}">
            <div>${message.content}</div>
            <div class="text-xs mt-1 opacity-75">
                ${formatTime(message.timestamp)}
            </div>
        </div>
    `;
    
    chatContainer.appendChild(messageElement);
}

// Format time for messages
function formatTime(date) {
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Vừa xong';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} phút trước`;
    
    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    }
    
    return date.toLocaleDateString('vi-VN', {
        day: '2-digit', month: '2-digit',
        hour: '2-digit', minute: '2-digit'
    });
}

// Enhanced message input handling
function setupMessageInput() {
    const messageInput = document.querySelector('input[placeholder="Nhập tin nhắn..."]');
    const sendButton = document.querySelector('.main-button');
    
    if (messageInput && sendButton) {
        // Enhanced input with better UX
        messageInput.addEventListener('keydown', handleMessageKeyDown);
        messageInput.addEventListener('input', handleTypingIndicator);
        messageInput.addEventListener('paste', handleMessagePaste);
        
        sendButton.addEventListener('click', sendMessage);
        
        // Add emoji button functionality
        const emojiButton = document.querySelector('button[title="Emoji"]') || 
                           document.querySelectorAll('.p-2.hover\\:bg-gray-700\\/50')[0];
        if (emojiButton) {
            emojiButton.addEventListener('click', showEmojiPicker);
        }
        
        // Add attachment button functionality  
        const attachButton = document.querySelectorAll('.p-2.hover\\:bg-gray-700\\/50')[1];
        if (attachButton) {
            attachButton.addEventListener('click', showAttachmentOptions);
        }
    }
}

function handleMessageKeyDown(event) {
    const input = event.target;
    
    // Send message on Enter (but not Shift+Enter for multiline)
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
    
    // Clear input on Escape
    if (event.key === 'Escape') {
        input.value = '';
        stopTypingIndicator();
    }
}

function handleTypingIndicator(event) {
    const input = event.target;
    
    if (input.value.trim()) {
        startTypingIndicator();
    } else {
        stopTypingIndicator();
    }
}

function handleMessagePaste(event) {
    const items = (event.clipboardData || window.clipboardData).items;
    
    for (let item of items) {
        if (item.type.indexOf('image') !== -1) {
            event.preventDefault();
            const file = item.getAsFile();
            handleImagePaste(file);
            break;
        }
    }
}

function sendMessage() {
    const messageInput = document.querySelector('input[placeholder="Nhập tin nhắn..."]');
    if (!messageInput) return;
    
    const message = messageInput.value.trim();
    if (!message) return;
    
    // Add message with animation
    addMessage({
        sender: 'user',
        content: message,
        type: 'text'
    });
    
    // Clear input and stop typing indicator
    messageInput.value = '';
    stopTypingIndicator();
    
    // Show sent feedback
    messageInput.placeholder = 'Đã gửi...';
    setTimeout(() => {
        messageInput.placeholder = 'Nhập tin nhắn...';
    }, 1000);
    
    // Focus back to input
    messageInput.focus();
}

// Typing indicator functionality
let typingTimeout;
let isTyping = false;

function startTypingIndicator() {
    if (isTyping) return;
    
    isTyping = true;
    chatState.typingIndicators.add('user');
    
    // Show typing animation in UI
    showTypingAnimation();
    
    // Clear existing timeout
    clearTimeout(typingTimeout);
    
    // Stop typing after 3 seconds of inactivity
    typingTimeout = setTimeout(() => {
        stopTypingIndicator();
    }, 3000);
}

function stopTypingIndicator() {
    isTyping = false;
    chatState.typingIndicators.delete('user');
    hideTypingAnimation();
    clearTimeout(typingTimeout);
}

function showTypingAnimation() {
    const existingIndicator = document.querySelector('.typing-indicator');
    if (existingIndicator) return;
    
    const chatContainer = document.querySelector('.flex-1.p-4.space-y-4.overflow-y-auto');
    if (!chatContainer) return;
    
    const indicator = document.createElement('div');
    indicator.className = 'typing-indicator flex items-start gap-3';
    indicator.innerHTML = `
        <img src="https://placehold.co/32x32/4F46E5/FFFFFF?text=A" alt="User Avatar" class="w-8 h-8 rounded-full"/>
        <div class="bg-gray-700/50 p-3 rounded-lg rounded-tl-none max-w-xs">
            <div class="flex gap-1">
                <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0ms"></div>
                <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 150ms"></div>
                <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 300ms"></div>
            </div>
        </div>
    `;
    
    chatContainer.appendChild(indicator);
    scrollToBottom();
}

function hideTypingAnimation() {
    const indicator = document.querySelector('.typing-indicator');
    if (indicator) {
        indicator.remove();
    }
}

// Enhanced emoji picker
function showEmojiPicker() {
    const existingPicker = document.querySelector('.emoji-picker');
    if (existingPicker) {
        existingPicker.remove();
        return;
    }
    
    const emojis = ['😀', '😂', '❤️', '👍', '👎', '😍', '🤔', '😢', '😠', '🎉', '🔥', '💯', '⭐', '💫', '🌟'];
    
    const picker = document.createElement('div');
    picker.className = 'emoji-picker fixed bottom-20 right-4 bg-gray-800 border border-gray-700 rounded-lg p-3 z-50 shadow-xl';
    picker.innerHTML = `
        <div class="grid grid-cols-5 gap-2">
            ${emojis.map(emoji => `
                <button class="p-2 hover:bg-gray-700 rounded text-xl transition-colors" onclick="insertEmoji('${emoji}')">
                    ${emoji}
                </button>
            `).join('')}
        </div>
    `;
    
    document.body.appendChild(picker);
    
    // Close picker when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function closeEmojiPicker(e) {
            if (!picker.contains(e.target)) {
                picker.remove();
                document.removeEventListener('click', closeEmojiPicker);
            }
        });
    }, 100);
}

function insertEmoji(emoji) {
    const messageInput = document.querySelector('input[placeholder="Nhập tin nhắn..."]');
    if (messageInput) {
        messageInput.value += emoji;
        messageInput.focus();
    }
    
    const picker = document.querySelector('.emoji-picker');
    if (picker) {
        picker.remove();
    }
}

// Attachment options
function showAttachmentOptions() {
    const options = document.createElement('div');
    options.className = 'attachment-options fixed bottom-20 right-4 bg-gray-800 border border-gray-700 rounded-lg p-2 z-50 shadow-xl';
    options.innerHTML = `
        <div class="space-y-1 min-w-48">
            <button onclick="handleFileUpload('image')" class="w-full flex items-center gap-3 p-2 hover:bg-gray-700 rounded text-white text-sm">
                📷 Ảnh
            </button>
            <button onclick="handleFileUpload('file')" class="w-full flex items-center gap-3 p-2 hover:bg-gray-700 rounded text-white text-sm">
                📎 File
            </button>
            <button onclick="shareLocation()" class="w-full flex items-center gap-3 p-2 hover:bg-gray-700 rounded text-white text-sm">
                📍 Vị trí
            </button>
        </div>
    `;
    
    document.body.appendChild(options);
    
    // Close options when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function closeAttachmentOptions(e) {
            if (!options.contains(e.target)) {
                options.remove();
                document.removeEventListener('click', closeAttachmentOptions);
            }
        });
    }, 100);
}

function handleFileUpload(type) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = type === 'image' ? 'image/*' : '*/*';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (file) {
            showCallNotification(`📎 Đang tải lên ${file.name}...`, 'info');
            // Simulate file upload
            setTimeout(() => {
                addMessage({
                    sender: 'user',
                    content: `Đã chia sẻ file: ${file.name}`,
                    type: 'file'
                });
                showCallNotification('✅ Tải lên thành công!', 'success');
            }, 1500);
        }
    };
    input.click();
    
    // Close attachment options
    const options = document.querySelector('.attachment-options');
    if (options) options.remove();
}

// Enhanced keyboard shortcuts
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(event) {
        // Only handle shortcuts when not typing in input
        const activeElement = document.activeElement;
        const isTyping = activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA';
        
        if (isTyping) return;
        
        // Keyboard shortcuts
        if (event.ctrlKey || event.metaKey) {
            switch(event.key) {
                case 'Enter':
                    event.preventDefault();
                    startVideoCall();
                    break;
                case 'Shift+Enter':
                    event.preventDefault();
                    startVoiceCall();
                    break;
            }
        }
        
        // Single key shortcuts
        switch(event.key) {
            case 'Escape':
                if (currentCall.state !== 'none') {
                    endCall();
                }
                break;
            case 'm':
                if (currentCall.state === 'active') {
                    toggleMute();
                }
                break;
            case 'v':
                if (currentCall.state === 'active') {
                    toggleVideo();
                }
                break;
        }
    });
}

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
