// Enhanced Messages System - Complete Version
// Advanced chat with camera, video calls, typing indicators, emoji picker, file upload

// Chat state management
const chatState = {
    isConnected: false,
    messages: [],
    typingUsers: new Set(),
    currentCall: null,
    mediaStream: null,
    remoteStream: null,
    localVideo: null,
    remoteVideo: null,
    isAudioMuted: false,
    isVideoMuted: false,
    typingTimeout: null,
    lastTypingTime: 0,
    notifications: new Set()
};

// Sound effects with Web Audio API
const audioContext = new (window.AudioContext || window.webkitAudioContext)();
const sounds = {
    notification: createBeepSound(800, 0.1, 'sine'),
    typing: createBeepSound(400, 0.05, 'square'),
    call: createBeepSound(600, 0.3, 'triangle'),
    success: createBeepSound(900, 0.2, 'sine'),
    error: createBeepSound(300, 0.3, 'sawtooth')
};

function createBeepSound(frequency, duration, waveType = 'sine') {
    return function() {
        try {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = frequency;
            oscillator.type = waveType;
            
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + duration);
        } catch (error) {
            console.log('Audio context not available');
        }
    };
}

// Enhanced notification system
function showCallNotification(message, type = 'info', duration = 3000, hasProgress = false) {
    const notificationContainer = document.querySelector('.notification-container') || createNotificationContainer();
    
    const notification = document.createElement('div');
    const notificationId = Date.now() + Math.random();
    notification.className = `notification notification-${type} transform translate-x-full transition-all duration-300 ease-out`;
    notification.dataset.id = notificationId;
    
    let progressBar = '';
    if (hasProgress) {
        progressBar = `<div class="progress-bar-container"><div class="progress-bar"></div></div>`;
    }
    
    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-message">${message}</span>
            <button onclick="dismissNotification('${notificationId}')" class="notification-close">×</button>
        </div>
        ${progressBar}
    `;
    
    notificationContainer.appendChild(notification);
    chatState.notifications.add(notificationId);
    
    // Play sound based on type
    if (sounds[type]) {
        sounds[type]();
    }
    
    // Animate in
    setTimeout(() => {
        notification.classList.remove('translate-x-full');
        notification.classList.add('translate-x-0');
    }, 10);
    
    // Progress animation
    if (hasProgress) {
        const progressBar = notification.querySelector('.progress-bar');
        if (progressBar) {
            progressBar.style.width = '100%';
            progressBar.style.transition = `width ${duration}ms linear`;
            setTimeout(() => {
                progressBar.style.width = '0%';
            }, 50);
        }
    }
    
    // Auto dismiss
    setTimeout(() => {
        dismissNotification(notificationId);
    }, duration);
    
    return notificationId;
}

function createNotificationContainer() {
    const container = document.createElement('div');
    container.className = 'notification-container fixed top-4 right-4 z-50 space-y-2';
    document.body.appendChild(container);
    return container;
}

function dismissNotification(notificationId) {
    const notification = document.querySelector(`[data-id="${notificationId}"]`);
    if (notification) {
        notification.classList.add('translate-x-full', 'opacity-0');
        setTimeout(() => {
            notification.remove();
            chatState.notifications.delete(notificationId);
        }, 300);
    }
}

// Enhanced typing indicator
function showTypingIndicator(username = 'Cosmo') {
    chatState.typingUsers.add(username);
    updateTypingDisplay();
    
    if (sounds.typing) {
        sounds.typing();
    }
    
    // Auto hide after 3 seconds
    setTimeout(() => {
        hideTypingIndicator(username);
    }, 3000);
}

function hideTypingIndicator(username = 'Cosmo') {
    chatState.typingUsers.delete(username);
    updateTypingDisplay();
}

function updateTypingDisplay() {
    let typingContainer = document.querySelector('.typing-indicator-container');
    
    if (chatState.typingUsers.size === 0) {
        if (typingContainer) {
            typingContainer.remove();
        }
        return;
    }
    
    if (!typingContainer) {
        typingContainer = document.createElement('div');
        typingContainer.className = 'typing-indicator-container px-4 py-2';
        
        const chatContainer = document.querySelector('.flex-1.p-4.space-y-4.overflow-y-auto');
        if (chatContainer) {
            chatContainer.appendChild(typingContainer);
        }
    }
    
    const users = Array.from(chatState.typingUsers);
    const typingText = users.length === 1 
        ? `${users[0]} đang gõ...` 
        : `${users.join(', ')} đang gõ...`;
    
    typingContainer.innerHTML = `
        <div class="flex items-center space-x-2 text-gray-500 text-sm">
            <div class="typing-dots">
                <span class="dot"></span>
                <span class="dot"></span>
                <span class="dot"></span>
            </div>
            <span>${typingText}</span>
        </div>
    `;
    
    scrollToBottom();
}

// Camera and video call functions
async function startVideoCall() {
    try {
        showCallNotification('📹 Đang khởi động video call...', 'info', 2000, true);
        
        const constraints = {
            video: {
                width: { ideal: 1280, max: 1920 },
                height: { ideal: 720, max: 1080 },
                frameRate: { ideal: 30, max: 60 },
                facingMode: 'user'
            },
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            }
        };
        
        // Try with ideal constraints first
        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (error) {
            console.log('Falling back to basic constraints:', error);
            // Fallback to basic constraints
            stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true
            });
        }
        
        chatState.mediaStream = stream;
        
        // Show call interface
        showCallInterface('video');
        
        // Set up local video
        const localVideo = document.getElementById('localVideo');
        if (localVideo) {
            localVideo.srcObject = stream;
            chatState.localVideo = localVideo;
        }
        
        // Simulate incoming call acceptance
        setTimeout(() => {
            showCallNotification('✅ Video call đã kết nối!', 'success');
            if (sounds.success) sounds.success();
            
            // Start simulated remote video
            simulateRemoteVideo();
        }, 2000);
        
    } catch (error) {
        console.error('Lỗi khởi động video call:', error);
        showCallNotification('❌ Không thể truy cập camera: ' + error.message, 'error');
    }
}

async function startVoiceCall() {
    try {
        showCallNotification('📞 Đang khởi động voice call...', 'info', 2000, true);
        
        const stream = await navigator.mediaDevices.getUserMedia({ 
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            }
        });
        
        chatState.mediaStream = stream;
        showCallInterface('voice');
        
        setTimeout(() => {
            showCallNotification('✅ Voice call đã kết nối!', 'success');
            if (sounds.success) sounds.success();
        }, 1500);
        
    } catch (error) {
        console.error('Lỗi khởi động voice call:', error);
        showCallNotification('❌ Không thể truy cập microphone: ' + error.message, 'error');
    }
}

function showCallInterface(type) {
    const callOverlay = document.getElementById('callOverlay');
    if (!callOverlay) return;
    
    callOverlay.classList.remove('hidden');
    chatState.currentCall = { type, startTime: new Date() };
    
    // Update call info
    const callInfo = callOverlay.querySelector('.call-info');
    if (callInfo) {
        callInfo.innerHTML = `
            <div class="text-center">
                <div class="text-2xl font-bold mb-2">Cosmo Explorer</div>
                <div class="text-lg mb-4">${type === 'video' ? '📹 Video Call' : '📞 Voice Call'}</div>
                <div class="call-duration text-sm opacity-75" id="callDuration">00:00</div>
            </div>
        `;
        
        // Start call timer
        startCallTimer();
    }
    
    // Show/hide video elements
    const videoContainer = callOverlay.querySelector('.video-container');
    if (videoContainer) {
        videoContainer.style.display = type === 'video' ? 'block' : 'none';
    }
}

function startCallTimer() {
    const callDuration = document.getElementById('callDuration');
    if (!callDuration || !chatState.currentCall) return;
    
    const interval = setInterval(() => {
        if (!chatState.currentCall) {
            clearInterval(interval);
            return;
        }
        
        const elapsed = Math.floor((new Date() - chatState.currentCall.startTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        
        callDuration.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }, 1000);
}

function simulateRemoteVideo() {
    // Create a simple pattern for remote video simulation
    const remoteVideo = document.getElementById('remoteVideo');
    if (!remoteVideo) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    
    // Create gradient animation
    let frame = 0;
    function animate() {
        if (!chatState.currentCall) return;
        
        // Create animated gradient
        const gradient = ctx.createRadialGradient(
            320 + Math.sin(frame * 0.02) * 100, 
            240 + Math.cos(frame * 0.03) * 80, 
            50,
            320, 240, 300
        );
        
        gradient.addColorStop(0, `hsl(${frame * 2}, 70%, 50%)`);
        gradient.addColorStop(0.5, `hsl(${frame * 2 + 120}, 60%, 40%)`);
        gradient.addColorStop(1, `hsl(${frame * 2 + 240}, 80%, 30%)`);
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Add some text
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Remote Video Simulation', canvas.width / 2, canvas.height / 2);
        
        frame++;
        requestAnimationFrame(animate);
    }
    
    animate();
    remoteVideo.srcObject = canvas.captureStream(30);
}

function endCall() {
    showCallNotification('📞 Đang kết thúc cuộc gọi...', 'info', 1000);
    
    // Stop media streams
    if (chatState.mediaStream) {
        chatState.mediaStream.getTracks().forEach(track => track.stop());
        chatState.mediaStream = null;
    }
    
    // Hide call interface
    const callOverlay = document.getElementById('callOverlay');
    if (callOverlay) {
        callOverlay.classList.add('hidden');
    }
    
    // Reset call state
    chatState.currentCall = null;
    chatState.isAudioMuted = false;
    chatState.isVideoMuted = false;
    
    // Reset button states
    const muteBtn = document.querySelector('[onclick="toggleMute()"]');
    const videoBtn = document.querySelector('[onclick="toggleVideo()"]');
    
    if (muteBtn) muteBtn.innerHTML = '🎤';
    if (videoBtn) videoBtn.innerHTML = '📹';
    
    setTimeout(() => {
        showCallNotification('✅ Cuộc gọi đã kết thúc', 'success');
    }, 500);
}

function toggleMute() {
    if (!chatState.mediaStream) return;
    
    const audioTracks = chatState.mediaStream.getAudioTracks();
    if (audioTracks.length > 0) {
        chatState.isAudioMuted = !chatState.isAudioMuted;
        audioTracks[0].enabled = !chatState.isAudioMuted;
        
        const muteBtn = document.querySelector('[onclick="toggleMute()"]');
        if (muteBtn) {
            muteBtn.innerHTML = chatState.isAudioMuted ? '🔇' : '🎤';
        }
        
        showCallNotification(
            chatState.isAudioMuted ? '🔇 Đã tắt mic' : '🎤 Đã bật mic', 
            'info', 
            1000
        );
    }
}

function toggleVideo() {
    if (!chatState.mediaStream) return;
    
    const videoTracks = chatState.mediaStream.getVideoTracks();
    if (videoTracks.length > 0) {
        chatState.isVideoMuted = !chatState.isVideoMuted;
        videoTracks[0].enabled = !chatState.isVideoMuted;
        
        const videoBtn = document.querySelector('[onclick="toggleVideo()"]');
        if (videoBtn) {
            videoBtn.innerHTML = chatState.isVideoMuted ? '📹❌' : '📹';
        }
        
        showCallNotification(
            chatState.isVideoMuted ? '📹❌ Đã tắt camera' : '📹 Đã bật camera', 
            'info', 
            1000
        );
    }
}

function answerCall() {
    showCallNotification('✅ Đã nhận cuộc gọi', 'success');
    // Implementation would depend on the calling system
}

function addParticipant() {
    showCallNotification('👥 Tính năng thêm thành viên đang được phát triển', 'info');
}

function shareScreen() {
    showCallNotification('🖥️ Tính năng chia sẻ màn hình đang được phát triển', 'info');
}

// Enhanced emoji picker
function showEmojiPicker() {
    // Remove existing emoji picker
    const existingPicker = document.querySelector('.emoji-picker');
    if (existingPicker) {
        existingPicker.remove();
        return;
    }
    
    const emojiPicker = document.createElement('div');
    emojiPicker.className = 'emoji-picker absolute bottom-16 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-4 z-10';
    
    const emojis = [
        '😀', '😂', '🥰', '😍', '🤔', '👍', '👎', '❤️', 
        '🎉', '🔥', '⭐', '🌟', '🚀', '🌙', '☀️', '🌈',
        '🎈', '🎁', '🍕', '🍔', '☕', '🍺', '🎵', '📱'
    ];
    
    let emojiHTML = '<div class="emoji-grid grid grid-cols-6 gap-2">';
    emojis.forEach(emoji => {
        emojiHTML += `
            <button onclick="insertEmoji('${emoji}')" 
                    class="emoji-btn hover:bg-gray-100 dark:hover:bg-gray-700 p-2 rounded transition-colors text-xl">
                ${emoji}
            </button>
        `;
    });
    emojiHTML += '</div>';
    
    emojiPicker.innerHTML = emojiHTML;
    
    // Position relative to emoji button
    const chatInput = document.querySelector('input[placeholder*="Nhập tin nhắn"]');
    const inputContainer = chatInput?.parentElement;
    
    if (inputContainer) {
        inputContainer.style.position = 'relative';
        inputContainer.appendChild(emojiPicker);
    }
    
    // Close on click outside
    setTimeout(() => {
        document.addEventListener('click', function closeEmojiPicker(e) {
            if (!emojiPicker.contains(e.target) && !e.target.classList.contains('emoji-button')) {
                emojiPicker.remove();
                document.removeEventListener('click', closeEmojiPicker);
            }
        });
    }, 100);
}

function insertEmoji(emoji) {
    const chatInput = document.querySelector('input[placeholder*="Nhập tin nhắn"]');
    if (chatInput) {
        chatInput.value += emoji;
        chatInput.focus();
        
        // Close emoji picker
        const emojiPicker = document.querySelector('.emoji-picker');
        if (emojiPicker) {
            emojiPicker.remove();
        }
    }
}

// File upload and attachment functions
function showAttachmentOptions() {
    // Remove existing options
    const existingOptions = document.querySelector('.attachment-options');
    if (existingOptions) {
        existingOptions.remove();
        return;
    }
    
    const attachmentOptions = document.createElement('div');
    attachmentOptions.className = 'attachment-options absolute bottom-16 left-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-10';
    
    attachmentOptions.innerHTML = `
        <div class="space-y-1">
            <button onclick="handleFileUpload('image')" class="attachment-option w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded flex items-center space-x-2">
                <span>🖼️</span>
                <span>Hình ảnh</span>
            </button>
            <button onclick="handleFileUpload('file')" class="attachment-option w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded flex items-center space-x-2">
                <span>📎</span>
                <span>Tệp tin</span>
            </button>
            <button onclick="shareLocation()" class="attachment-option w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded flex items-center space-x-2">
                <span>📍</span>
                <span>Vị trí</span>
            </button>
        </div>
    `;
    
    // Position relative to attachment button
    const chatInput = document.querySelector('input[placeholder*="Nhập tin nhắn"]');
    const inputContainer = chatInput?.parentElement;
    
    if (inputContainer) {
        inputContainer.style.position = 'relative';
        inputContainer.appendChild(attachmentOptions);
    }
    
    // Close on click outside
    setTimeout(() => {
        document.addEventListener('click', function closeAttachmentOptions(e) {
            if (!attachmentOptions.contains(e.target) && !e.target.classList.contains('attachment-button')) {
                attachmentOptions.remove();
                document.removeEventListener('click', closeAttachmentOptions);
            }
        });
    }, 100);
}

function handleFileUpload(type) {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    
    if (type === 'image') {
        fileInput.accept = 'image/*';
        fileInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                handleImageUpload(file);
            }
        });
    } else {
        fileInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                handleDocumentUpload(file);
            }
        });
    }
    
    fileInput.click();
    
    // Close attachment options
    const options = document.querySelector('.attachment-options');
    if (options) options.remove();
}

function handleImageUpload(file) {
    if (file.size > 10 * 1024 * 1024) { // 10MB limit
        showCallNotification('❌ Ảnh quá lớn (tối đa 10MB)', 'error');
        return;
    }
    
    showCallNotification('📤 Đang tải ảnh lên...', 'info', 3000, true);
    
    const reader = new FileReader();
    reader.onload = function(e) {
        setTimeout(() => {
            addMessage({
                sender: 'user',
                content: `Đã chia sẻ ảnh: ${file.name}`,
                type: 'image',
                imageData: e.target.result,
                fileSize: formatFileSize(file.size)
            });
            showCallNotification('✅ Ảnh đã được chia sẻ!', 'success');
            
            // Simulate participant response
            setTimeout(() => {
                showTypingIndicator();
                setTimeout(() => {
                    addMessage({
                        sender: 'participant',
                        content: 'Ảnh đẹp quá! 📸✨',
                        type: 'text'
                    });
                }, 2000);
            }, 1000);
        }, 1500);
    };
    reader.readAsDataURL(file);
}

function handleDocumentUpload(file) {
    if (file.size > 50 * 1024 * 1024) { // 50MB limit
        showCallNotification('❌ Tệp quá lớn (tối đa 50MB)', 'error');
        return;
    }
    
    showCallNotification('📤 Đang tải tệp lên...', 'info', 3000, true);
    
    setTimeout(() => {
        addMessage({
            sender: 'user',
            content: `Đã chia sẻ tệp: ${file.name}`,
            type: 'file',
            fileName: file.name,
            fileSize: formatFileSize(file.size),
            fileType: getFileType(file.name)
        });
        showCallNotification('✅ Tệp đã được chia sẻ!', 'success');
    }, 1500);
}

function shareLocation() {
    if (!navigator.geolocation) {
        showCallNotification('❌ Trình duyệt không hỗ trợ định vị', 'error');
        return;
    }
    
    showCallNotification('📍 Đang lấy vị trí...', 'info', 5000, true);
    
    navigator.geolocation.getCurrentPosition(
        function(position) {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            
            addMessage({
                sender: 'user',
                content: `📍 Đã chia sẻ vị trí`,
                type: 'location',
                coordinates: { lat, lng },
                locationText: `${lat.toFixed(4)}, ${lng.toFixed(4)}`
            });
            
            showCallNotification('✅ Vị trí đã được chia sẻ!', 'success');
        },
        function(error) {
            let errorMessage = '❌ Không thể lấy vị trí';
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage = '❌ Bạn đã từ chối chia sẻ vị trí';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage = '❌ Không thể xác định vị trí';
                    break;
                case error.TIMEOUT:
                    errorMessage = '❌ Hết thời gian chờ';
                    break;
            }
            showCallNotification(errorMessage, 'error');
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000 // 5 minutes
        }
    );
    
    // Close attachment options
    const options = document.querySelector('.attachment-options');
    if (options) options.remove();
}

// Message handling functions
function addMessage(messageData) {
    const messageObj = {
        id: Date.now() + Math.random(),
        sender: messageData.sender,
        content: messageData.content,
        timestamp: new Date(),
        type: messageData.type || 'text',
        status: messageData.sender === 'user' ? 'sent' : 'received',
        ...messageData
    };
    
    chatState.messages.push(messageObj);
    renderMessage(messageObj);
    scrollToBottom();
    
    // Play notification sound for received messages
    if (messageData.sender !== 'user' && sounds.notification) {
        sounds.notification();
    }
}

function renderMessage(message) {
    const chatContainer = document.querySelector('.flex-1.p-4.space-y-4.overflow-y-auto');
    if (!chatContainer) return;
    
    const messageElement = document.createElement('div');
    messageElement.className = `flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`;
    messageElement.dataset.messageId = message.id;
    
    const bubbleClass = message.sender === 'user' 
        ? 'bg-indigo-600 text-white' 
        : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white';
    
    let content = '';
    switch (message.type) {
        case 'image':
            content = `
                <div class="space-y-2">
                    <img src="${message.imageData}" alt="Shared image" class="max-w-xs rounded-lg cursor-pointer" onclick="openImageModal('${message.imageData}')">
                    <div class="text-sm opacity-75">${message.content}</div>
                    ${message.fileSize ? `<div class="text-xs opacity-50">${message.fileSize}</div>` : ''}
                </div>
            `;
            break;
            
        case 'file':
            const fileIcon = getFileIcon(message.fileType);
            content = `
                <div class="space-y-2">
                    <div class="flex items-center space-x-3 p-2 bg-black bg-opacity-10 rounded">
                        <div class="text-2xl">${fileIcon}</div>
                        <div>
                            <div class="font-medium">${message.fileName}</div>
                            <div class="text-xs opacity-75">${message.fileSize}</div>
                        </div>
                    </div>
                    <div class="text-sm">${message.content}</div>
                </div>
            `;
            break;
            
        case 'location':
            content = `
                <div class="space-y-2">
                    <div class="p-3 bg-black bg-opacity-10 rounded-lg">
                        <div class="flex items-center space-x-2 mb-2">
                            <span class="text-xl">📍</span>
                            <span class="font-medium">Vị trí</span>
                        </div>
                        <div class="text-sm font-mono">${message.locationText}</div>
                        <button onclick="openMap(${message.coordinates.lat}, ${message.coordinates.lng})" 
                                class="text-xs underline mt-1 hover:no-underline">
                            Xem trên bản đồ
                        </button>
                    </div>
                    <div class="text-sm">${message.content}</div>
                </div>
            `;
            break;
            
        default:
            content = message.content;
    }
    
    messageElement.innerHTML = `
        <div class="max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${bubbleClass} message-bubble">
            ${content}
            <div class="text-xs mt-1 opacity-75">
                ${formatTime(message.timestamp)}
                ${message.sender === 'user' ? (message.status === 'sent' ? ' ✓' : ' ⏳') : ''}
            </div>
        </div>
    `;
    
    chatContainer.appendChild(messageElement);
}

function scrollToBottom() {
    const chatContainer = document.querySelector('.flex-1.p-4.space-y-4.overflow-y-auto');
    if (chatContainer) {
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }
}

// Utility functions
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getFileType(filename) {
    const ext = filename.toLowerCase().split('.').pop();
    const types = {
        pdf: 'pdf', doc: 'document', docx: 'document',
        xls: 'spreadsheet', xlsx: 'spreadsheet',
        ppt: 'presentation', pptx: 'presentation',
        zip: 'archive', rar: 'archive', '7z': 'archive',
        mp3: 'audio', wav: 'audio', flac: 'audio',
        mp4: 'video', avi: 'video', mov: 'video',
        txt: 'text', json: 'code', js: 'code', html: 'code', css: 'code'
    };
    return types[ext] || 'file';
}

function getFileIcon(type) {
    const icons = {
        pdf: '📄', document: '📝', spreadsheet: '📊',
        presentation: '📊', archive: '🗜️', audio: '🎵',
        video: '🎬', text: '📄', code: '💻', image: '🖼️'
    };
    return icons[type] || '📎';
}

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

function openImageModal(imageSrc) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50';
    modal.onclick = () => modal.remove();
    
    modal.innerHTML = `
        <div class="relative max-w-4xl max-h-4xl p-4">
            <img src="${imageSrc}" alt="Full size image" class="max-w-full max-h-full rounded-lg">
            <button onclick="event.stopPropagation(); this.parentElement.parentElement.remove()" 
                    class="absolute top-2 right-2 text-white text-3xl hover:text-gray-300">×</button>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function openMap(lat, lng) {
    const mapUrl = `https://www.google.com/maps?q=${lat},${lng}`;
    window.open(mapUrl, '_blank');
}

// Keyboard shortcuts
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Don't trigger shortcuts when typing in input fields
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            return;
        }
        
        switch (true) {
            case e.ctrlKey && e.key === 'Enter':
                e.preventDefault();
                if (!chatState.currentCall) {
                    startVideoCall();
                }
                break;
                
            case e.key === 'Escape':
                e.preventDefault();
                if (chatState.currentCall) {
                    endCall();
                }
                // Close any open modals/pickers
                document.querySelectorAll('.emoji-picker, .attachment-options').forEach(el => el.remove());
                break;
                
            case e.key.toLowerCase() === 'm' && chatState.currentCall:
                e.preventDefault();
                toggleMute();
                break;
                
            case e.key.toLowerCase() === 'v' && chatState.currentCall:
                e.preventDefault();
                toggleVideo();
                break;
        }
    });
}

// Chat input handling
function setupChatInput() {
    const chatInput = document.querySelector('input[placeholder*="Nhập tin nhắn"]');
    if (!chatInput) return;
    
    let typingTimer;
    
    chatInput.addEventListener('input', function() {
        // Simulate typing indicator for other users
        const now = Date.now();
        if (now - chatState.lastTypingTime > 1000) {
            chatState.lastTypingTime = now;
            // In a real app, this would send a typing indicator to other users
        }
        
        // Clear existing timer
        clearTimeout(typingTimer);
        
        // Set timer to stop typing indicator
        typingTimer = setTimeout(() => {
            // In a real app, this would stop the typing indicator
        }, 2000);
    });
    
    chatInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
}

function sendMessage() {
    const chatInput = document.querySelector('input[placeholder*="Nhập tin nhắn"]');
    if (!chatInput) return;
    
    const message = chatInput.value.trim();
    if (!message) return;
    
    // Add user message
    addMessage({
        sender: 'user',
        content: message,
        type: 'text'
    });
    
    // Clear input
    chatInput.value = '';
    
    // Simulate participant response
    setTimeout(() => {
        showTypingIndicator();
        setTimeout(() => {
            const responses = [
                'Thật thú vị! 🌟',
                'Tôi hiểu rồi! 👍',
                'Có vẻ hay đấy! 🚀',
                'Chúng ta hãy khám phá thêm nhé! 🔍',
                'Ý kiến tuyệt vời! ⭐',
                'Mình cũng nghĩ vậy! 💫'
            ];
            const randomResponse = responses[Math.floor(Math.random() * responses.length)];
            
            addMessage({
                sender: 'participant',
                content: randomResponse,
                type: 'text'
            });
        }, 1500 + Math.random() * 1000);
    }, 500 + Math.random() * 1000);
}

// Chat history loading
function loadChatHistory() {
    // Get current user name
    const currentUser = window.getCurrentUser ? window.getCurrentUser() : { fullName: 'Alex' };
    const userName = currentUser.fullName.split(' ')[0]; // First name only
    
    const sampleMessages = [
        {
            sender: 'participant',
            content: `Chào ${userName}, bạn có kế hoạch quan sát mưa sao băng Perseid vào cuối tuần này không?`,
            timestamp: new Date(Date.now() - 3600000)
        },
        {
            sender: 'user',
            content: 'Chào Cosmo! Chắc chắn rồi, tôi đã chuẩn bị sẵn sàng. Chúng ta có thể gặp nhau ở đài thiên văn không?',
            timestamp: new Date(Date.now() - 1800000)
        },
        {
            sender: 'participant',
            content: 'Tuyệt vời! Hẹn gặp bạn ở đó nhé. 🔭✨',
            timestamp: new Date(Date.now() - 900000)
        }
    ];
    
    sampleMessages.forEach(msg => {
        const messageObj = {
            id: Date.now() + Math.random(),
            sender: msg.sender,
            content: msg.content,
            timestamp: msg.timestamp,
            type: 'text',
            status: 'sent'
        };
        chatState.messages.push(messageObj);
        renderMessage(messageObj);
    });
    
    scrollToBottom();
}

// Cosmic background with Three.js
function initCosmicBackground() {
    const canvas = document.getElementById('cosmic-bg');
    if (!canvas || typeof THREE === 'undefined') {
        console.log('Three.js not loaded or canvas not found');
        // Fallback to CSS background
        if (canvas) {
            canvas.style.background = 'radial-gradient(ellipse at center, rgba(76, 70, 229, 0.1) 0%, rgba(0, 0, 0, 0.8) 100%)';
        }
        return;
    }
    
    try {
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ 
            canvas: canvas, 
            alpha: true,
            antialias: window.innerWidth < 1920
        });
        
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        
        // Create stars
        const starsGeometry = new THREE.BufferGeometry();
        const starsMaterial = new THREE.PointsMaterial({ 
            color: 0xFFFFFF, 
            size: Math.random() * 2 + 0.5,
            transparent: true,
            opacity: 0.8
        });
        
        const starCount = window.innerWidth < 768 ? 5000 : 10000;
        const starsVertices = [];
        
        for (let i = 0; i < starCount; i++) {
            const x = (Math.random() - 0.5) * 2000;
            const y = (Math.random() - 0.5) * 2000;
            const z = (Math.random() - 0.5) * 2000;
            starsVertices.push(x, y, z);
        }
        
        starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));
        const stars = new THREE.Points(starsGeometry, starsMaterial);
        scene.add(stars);
        
        camera.position.z = 1;
        
        let animationId;
        function animate() {
            animationId = requestAnimationFrame(animate);
            stars.rotation.x += 0.0002;
            stars.rotation.y += 0.0003;
            renderer.render(scene, camera);
        }
        
        animate();
        
        // Handle resize
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            }, 250);
        });
        
        // Cleanup
        window.addEventListener('beforeunload', () => {
            if (animationId) cancelAnimationFrame(animationId);
            renderer.dispose();
            starsGeometry.dispose();
            starsMaterial.dispose();
        });
        
    } catch (error) {
        console.log('Three.js initialization failed:', error);
        canvas.style.background = 'radial-gradient(ellipse at center, rgba(76, 70, 229, 0.1) 0%, rgba(0, 0, 0, 0.8) 100%)';
    }
}

// Global functions for HTML
window.startVoiceCall = startVoiceCall;
window.startVideoCall = startVideoCall;
window.answerCall = answerCall;
window.endCall = endCall;
window.toggleMute = toggleMute;
window.toggleVideo = toggleVideo;
window.addParticipant = addParticipant;
window.shareScreen = shareScreen;
window.showEmojiPicker = showEmojiPicker;
window.insertEmoji = insertEmoji;
window.showAttachmentOptions = showAttachmentOptions;
window.handleFileUpload = handleFileUpload;
window.shareLocation = shareLocation;
window.sendMessage = sendMessage;
window.dismissNotification = dismissNotification;
window.openImageModal = openImageModal;
window.openMap = openMap;

window.toggleUserMenu = function() {
    const userMenu = document.getElementById('userMenu');
    if (userMenu) {
        userMenu.classList.toggle('hidden');
    }
};

window.handleLogout = function() {
    const confirmed = confirm('Bạn có chắc chắn muốn đăng xuất?');
    if (confirmed) {
        showCallNotification('👋 Đang đăng xuất...', 'info');
        setTimeout(() => {
            window.location.href = '/pages/login.html';
        }, 1000);
    }
};

// Initialize everything when the page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Enhanced Messages System Initializing...');
    
    // Wait for user profile system to load
    if (window.userProfile) {
        initializeWithUserProfile();
    } else {
        // Fallback if user profile system isn't loaded
        setTimeout(() => {
            if (window.userProfile) {
                initializeWithUserProfile();
            } else {
                initializeWithoutUserProfile();
            }
        }, 500);
    }
});

function initializeWithUserProfile() {
    const currentUser = window.getCurrentUser();
    console.log('👤 Current user:', currentUser);
    
    // Initialize cosmic background
    initCosmicBackground();
    
    // Set up chat features
    setupKeyboardShortcuts();
    setupChatInput();
    
    // Load chat history with user context
    setTimeout(() => {
        loadChatHistory();
        showCallNotification(`✨ Chào mừng ${currentUser.fullName}!`, 'success');
    }, 1000);
    
    // Show help message
    setTimeout(() => {
        showCallNotification('💡 Phím tắt: Ctrl+Enter (video call), M (mute), V (video), Esc (end call)', 'info', 5000);
    }, 3000);
    
    console.log('✅ Enhanced Messages System Loaded with User Profile!');
}

function initializeWithoutUserProfile() {
    console.log('⚠️ User Profile System not available, using fallback...');
    
    // Initialize cosmic background
    initCosmicBackground();
    
    // Set up chat features
    setupKeyboardShortcuts();
    setupChatInput();
    
    // Load chat history
    setTimeout(() => {
        loadChatHistory();
        showCallNotification('✨ Enhanced Messages System Ready!', 'success');
    }, 1000);
    
    // Show help message
    setTimeout(() => {
        showCallNotification('💡 Phím tắt: Ctrl+Enter (video call), M (mute), V (video), Esc (end call)', 'info', 5000);
    }, 3000);
    
    console.log('✅ Enhanced Messages System Loaded (Fallback Mode)!');
}

// Service Worker registration (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => console.log('SW registered'))
            .catch(error => console.log('SW registration failed'));
    });
}

// Export for modules (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        chatState,
        startVideoCall,
        startVoiceCall,
        endCall,
        addMessage,
        showCallNotification
    };
}
