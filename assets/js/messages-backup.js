// --- Page Navigation and User Menu Logic ---
document.addEventListener('DOMContentLoaded', async () => {
    // Initialize API client
    const api = new ApiClient();
    
    // Initialize cosmic background
    initCosmicBackground();
    
    // Initialize user menu
    initUserMenu();
    
    // Load messages data
    await loadConversations();
    await loadCurrentUserProfile();
});

// --- Data Loading Functions ---
async function loadConversations() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/pages/login.html';
            return;
        }
        
        const api = new ApiClient();
        const response = await api.request('/messages/conversations');
        
        if (response.success && response.conversations) {
            renderConversations(response.conversations);
        }
    } catch (error) {
        console.error('Error loading conversations:', error);
        // Keep existing demo data if API fails
    }
}

async function loadCurrentUserProfile() {
    console.log('Loading current user profile for messages...');
    try {
        const token = localStorage.getItem('token');
        console.log('Token found:', token ? 'Yes' : 'No');
        
        if (!token) {
            console.log('No token found - user needs to login');
            return;
        }
        
        const api = new ApiClient();
        console.log('Making API request to /auth/me');
        const response = await api.request('/auth/me');
        
        console.log('API response:', response);
        
        if (response.success && response.user) {
            console.log('User data received:', response.user);
            updateCurrentUserProfile(response.user);
            updateUserDropdownMenu(response.user);
            updateSidebarUserInfo(response.user);
        } else {
            console.error('API response was not successful:', response);
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
    }
}

function renderConversations(conversations) {
    const conversationsList = document.querySelector('#conversations-list');
    if (!conversationsList) return;
    
    // Clear existing demo conversations
    const existingConversations = conversationsList.querySelectorAll('.conversation-item');
    existingConversations.forEach(conversation => {
        if (conversation.textContent.includes('demo') || conversation.textContent.includes('placeholder')) {
            conversation.remove();
        }
    });
    
    // Add real conversations
    conversations.forEach(conversation => {
        const conversationElement = createConversationElement(conversation);
        conversationsList.appendChild(conversationElement);
    });
}

function createConversationElement(conversation) {
    const conversationDiv = document.createElement('div');
    conversationDiv.className = 'conversation-item flex items-center gap-4 p-4 hover:bg-gray-700/30 rounded-lg transition-colors cursor-pointer';
    
    const lastMessage = conversation.lastMessage || {};
    const timeAgo = formatTimeAgo(new Date(lastMessage.createdAt || conversation.updatedAt));
    
    conversationDiv.innerHTML = `
        <div class="relative">
            <img src="${conversation.participant.avatar}" alt="${conversation.participant.firstName}" class="w-12 h-12 rounded-full">
            ${conversation.unreadCount > 0 ? `
            <div class="absolute -top-1 -right-1 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                ${conversation.unreadCount}
            </div>
            ` : ''}
        </div>
        <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between">
                <h3 class="font-semibold text-white truncate">${conversation.participant.firstName} ${conversation.participant.lastName}</h3>
                <span class="text-sm text-gray-400">${timeAgo}</span>
            </div>
            <p class="text-sm text-gray-400 truncate">${lastMessage.content || 'Bắt đầu cuộc trò chuyện...'}</p>
        </div>
    `;
    
    conversationDiv.addEventListener('click', () => {
        loadConversation(conversation.participant._id);
    });
    
    return conversationDiv;
}

function updateCurrentUserProfile(user) {
    console.log('Updating messages profile with user:', user);
    
    // Validate user data first
    if (!validateUserData(user)) {
        console.error('Invalid user data, skipping profile update');
        return;
    }
    
    const fullName = `${user.firstName} ${user.lastName}`;
    const username = `@${user.username}`;
    
    // Update all instances of default names with real user data
    const allTextElements = document.querySelectorAll('*');
    allTextElements.forEach(element => {
        // Only update text nodes, not input values or other content
        if (element.childNodes.length === 1 && element.firstChild.nodeType === Node.TEXT_NODE) {
            if (element.textContent.trim() === 'Alex Starr') {
                element.textContent = fullName;
                console.log('Updated name element:', element);
            }
        }
        
        // Update @alexstarr usernames
        if (element.textContent.trim() === '@alexstarr') {
            element.textContent = username;
            console.log('Updated username element:', element);
        }
    });
    
    // Update avatar images using enhanced method
    const avatarImages = document.querySelectorAll('img[alt="User Avatar"], img[src*="placehold.co"], img[alt*="Alex"]');
    avatarImages.forEach(img => {
        setAvatarWithFallback(img, user.avatar, fullName);
        console.log('Updated avatar with fallback:', img);
    });
    
    // Update any h3 elements that contain "Alex Starr"
    const nameHeadings = document.querySelectorAll('h3');
    nameHeadings.forEach(heading => {
        if (heading.textContent.includes('Alex Starr')) {
            heading.textContent = heading.textContent.replace('Alex Starr', fullName);
            console.log('Updated heading:', heading);
        }
    });
    
    // Update user dropdown menu specifically
    const userDropdownName = document.querySelector('.user-dropdown .font-semibold, #userMenu .font-semibold');
    if (userDropdownName && (userDropdownName.textContent.includes('Alex Starr') || userDropdownName.textContent.trim() === 'Alex Starr')) {
        userDropdownName.textContent = fullName;
        console.log('Updated dropdown name:', userDropdownName);
    }
    
    const userDropdownUsername = document.querySelector('.user-dropdown .text-gray-400, #userMenu .text-gray-400');
    if (userDropdownUsername && userDropdownUsername.textContent.includes('@alexstarr')) {
        userDropdownUsername.textContent = username;
        console.log('Updated dropdown username:', userDropdownUsername);
    }
    
    // Update navigation user trigger
    const navUserTrigger = document.querySelector('[onclick="toggleUserMenu()"]');
    if (navUserTrigger) {
        const triggerImg = navUserTrigger.querySelector('img');
        if (triggerImg) {
            setAvatarWithFallback(triggerImg, user.avatar, fullName);
        }
    }
    
    console.log('Messages profile update completed for:', user.username);
}

function updateUserDropdownMenu(user) {
    console.log('Updating user dropdown menu...');
    
    // Update dropdown trigger avatar
    const dropdownAvatar = document.querySelector('.user-menu-trigger img, [onclick="toggleUserMenu()"] img');
    if (dropdownAvatar && user.avatar) {
        dropdownAvatar.src = user.avatar;
        dropdownAvatar.alt = `${user.firstName} ${user.lastName}`;
        console.log('Updated dropdown trigger avatar');
    }
    
    // Update dropdown menu content
    const dropdownMenu = document.getElementById('userMenu');
    if (dropdownMenu) {
        // Update avatar in dropdown
        const menuAvatar = dropdownMenu.querySelector('img');
        if (menuAvatar && user.avatar) {
            menuAvatar.src = user.avatar;
            menuAvatar.alt = `${user.firstName} ${user.lastName}`;
        }
        
        // Update name and username in dropdown
        const nameElement = dropdownMenu.querySelector('.font-semibold, .font-bold');
        if (nameElement) {
            nameElement.textContent = `${user.firstName} ${user.lastName}`;
        }
        
        const usernameElement = dropdownMenu.querySelector('.text-gray-400, .text-sm');
        if (usernameElement && usernameElement.textContent.includes('@')) {
            usernameElement.textContent = `@${user.username}`;
        }
    }
}

function updateSidebarUserInfo(user) {
    console.log('Updating sidebar user info...');
    
    // Update left sidebar user profile section
    const leftSidebar = document.querySelector('aside');
    if (leftSidebar) {
        // Update any user avatars in sidebar
        const sidebarAvatars = leftSidebar.querySelectorAll('img[alt*="Alex"], img[src*="placehold.co"]');
        sidebarAvatars.forEach(img => {
            if (user.avatar) {
                img.src = user.avatar;
            }
            img.alt = `${user.firstName} ${user.lastName}`;
        });
        
        // Update user names in sidebar
        const sidebarNames = leftSidebar.querySelectorAll('h3, .font-semibold, .font-bold');
        sidebarNames.forEach(element => {
            if (element.textContent.includes('Alex Starr')) {
                element.textContent = element.textContent.replace('Alex Starr', `${user.firstName} ${user.lastName}`);
            }
        });
        
        // Update usernames in sidebar  
        const sidebarUsernames = leftSidebar.querySelectorAll('.text-gray-400, .text-sm');
        sidebarUsernames.forEach(element => {
            if (element.textContent.includes('@alexstarr')) {
                element.textContent = element.textContent.replace('@alexstarr', `@${user.username}`);
            }
        });
    }
}

function formatTimeAgo(date) {
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) return 'Vừa xong';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} phút trước`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} giờ trước`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} ngày trước`;
    
    return date.toLocaleDateString('vi-VN');
}

// Helper function to handle avatar loading with fallback
function setAvatarWithFallback(imgElement, avatarUrl, userName) {
    if (!imgElement) return;
    
    // Set loading placeholder
    imgElement.style.opacity = '0.5';
    
    if (avatarUrl && avatarUrl !== 'https://placehold.co/100x100/333/white?text=Avatar') {
        imgElement.onload = () => {
            imgElement.style.opacity = '1';
            console.log('Avatar loaded successfully:', avatarUrl);
        };
        
        imgElement.onerror = () => {
            console.warn('Failed to load avatar, using fallback:', avatarUrl);
            imgElement.src = `https://placehold.co/100x100/444/white?text=${encodeURIComponent(userName.charAt(0))}`;
            imgElement.style.opacity = '1';
        };
        
        imgElement.src = avatarUrl;
    } else {
        // Use initial fallback
        imgElement.src = `https://placehold.co/100x100/444/white?text=${encodeURIComponent(userName.charAt(0))}`;
        imgElement.style.opacity = '1';
    }
    
    imgElement.alt = userName;
}

// Enhanced user profile validation
function validateUserData(user) {
    if (!user) {
        console.error('User data is null or undefined');
        return false;
    }
    
    const requiredFields = ['firstName', 'lastName', 'username'];
    const missingFields = requiredFields.filter(field => !user[field]);
    
    if (missingFields.length > 0) {
        console.error('Missing required user fields:', missingFields);
        return false;
    }
    
    console.log('User data validation passed:', {
        name: `${user.firstName} ${user.lastName}`,
        username: user.username,
        hasAvatar: !!user.avatar
    });
    
    return true;
}

// Action functions
async function loadConversation(userId) {
    try {
        const api = new ApiClient();
        const response = await api.request(`/messages/conversation/${userId}`);
        
        if (response.success && response.messages) {
            renderMessages(response.messages);
        }
    } catch (error) {
        console.error('Error loading conversation:', error);
    }
}

async function sendMessage(recipientId, content) {
    try {
        const api = new ApiClient();
        const response = await api.request('/messages', {
            method: 'POST',
            body: JSON.stringify({ recipient: recipientId, content })
        });
        
        if (response.success) {
            loadConversation(recipientId);
        }
    } catch (error) {
        console.error('Error sending message:', error);
    }
}

// --- Logout Function ---
function handleLogout() {
    try {
        if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
            localStorage.removeItem('token');
            sessionStorage.clear();
            console.log('User logged out successfully');
            window.location.href = '/pages/login.html';
        }
    } catch (error) {
        console.error('Error during logout:', error);
        localStorage.removeItem('token');
        window.location.href = '/pages/login.html';
    }
}


// --- 3D Cosmic Background Script ---
function initCosmicBackground() {
    try {
        const canvas = document.getElementById('cosmic-bg');
        if (!canvas) {
            console.warn('Cosmic background canvas not found');
            return;
        }

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 1000);
        camera.position.z = 1;
        const renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: true,
        });
        renderer.setSize(window.innerWidth, window.innerHeight);
        
        const starGeo = new THREE.BufferGeometry();
        const starCount = 6000;
        const posArray = new Float32Array(starCount * 3);
        for (let i = 0; i < starCount * 3; i++) {
            posArray[i] = (Math.random() - 0.5) * 600;
        }
        starGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
        const starMaterial = new THREE.PointsMaterial({
            size: 0.5,
            color: 0xaaaaaa,
            transparent: true,
        });
        const stars = new THREE.Points(starGeo, starMaterial);
        scene.add(stars);
        
        let mouseX = 0;
        let mouseY = 0;
        
        document.addEventListener('mousemove', (event) => {
            mouseX = event.clientX;
            mouseY = event.clientY;
        });
        
        const clock = new THREE.Clock();
        const animate = () => {
            requestAnimationFrame(animate);
            const elapsedTime = clock.getElapsedTime();
            stars.rotation.y = -mouseX * 0.00005;
            stars.rotation.x = -mouseY * 0.00005;
            camera.position.z = 1 + window.scrollY * 0.001;
            renderer.render(scene, camera);
        };
        animate();
        
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
        
    } catch (error) {
        console.error('Error initializing cosmic background:', error);
    }
}

// User menu functionality
function initUserMenu() {
    // Add event listeners for user menu
    window.toggleUserMenu = function() {
        const userMenu = document.getElementById('userMenu');
        if (userMenu) {
            userMenu.classList.toggle('hidden');
        }
    };
    
    // Close user menu when clicking outside
    document.addEventListener('click', function(event) {
        const userMenu = document.getElementById('userMenu');
        const userMenuTrigger = event.target.closest('[onclick="toggleUserMenu()"]');
        
        if (userMenu && !userMenu.contains(event.target) && !userMenuTrigger) {
            userMenu.classList.add('hidden');
        }
    });
    
    // Handle logout
    window.handleLogout = function() {
        localStorage.removeItem('token');
        window.location.href = '/login.html';
    };
}

// Toggle user menu dropdown (legacy - keeping for compatibility)
function toggleUserMenu() {
    const userMenu = document.getElementById('userMenu');
    if (userMenu) {
        userMenu.classList.toggle('hidden');
    }
}

// Close user menu when clicking outside (legacy - keeping for compatibility)
document.addEventListener('click', function(event) {
    const userMenu = document.getElementById('userMenu');
    const userMenuTrigger = event.target.closest('[onclick="toggleUserMenu()"]');
    
    if (userMenu && !userMenu.contains(event.target) && !userMenuTrigger) {
        userMenu.classList.add('hidden');
    }
});

// Make functions available globally
window.toggleUserMenu = toggleUserMenu;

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
    
    // Reset call state
    if (currentCall.timer) {
        clearInterval(currentCall.timer);
    }
    
    currentCall = {
        state: 'none',
        participant: null,
        startTime: null,
        timer: null,
        elapsedTime: 0
    };
}

function answerCall() {
    currentCall.state = 'active';
    currentCall.startTime = new Date();
    currentCall.elapsedTime = 0;
    
    // Start timer for call duration
    currentCall.timer = setInterval(() => {
        currentCall.elapsedTime++;
        updateCallTimer();
    }, 1000);
    
    renderCallScreen();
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
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}

function renderCallScreen() {
    const container = document.getElementById('call-container');
    if (!container) return;
    
    let callContent = '';
    
    switch (currentCall.state) {
        case 'outgoing':
            callContent = renderOutgoingCall();
            break;
        case 'incoming':
            callContent = renderIncomingCall();
            break;
        case 'active':
            callContent = renderActiveCall();
            break;
        default:
            callContent = '<div class="flex items-center justify-center h-full text-white">No active call</div>';
    }
    
    container.innerHTML = callContent;
}

function renderOutgoingCall() {
    return `
        <div class="w-full h-full flex flex-col items-center justify-center text-white text-center p-8">
            <img src="${currentCall.participant.avatar}" alt="${currentCall.participant.name}" 
                 class="w-32 h-32 rounded-full border-4 border-purple-400 pulsing-avatar mb-6"/>
            <h1 class="text-4xl font-bold">${currentCall.participant.name}</h1>
            <p class="text-xl text-gray-400 mt-2">Đang gọi...</p>
            <div class="absolute bottom-16 left-1/2 -translate-x-1/2 flex items-center justify-center">
                <button onclick="endCall()" class="call-button decline-button w-16 h-16 rounded-full flex items-center justify-center transition-all">
                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                </button>
            </div>
        </div>
    `;
}

function renderIncomingCall() {
    return `
        <div class="w-full h-full flex flex-col items-center justify-center text-white text-center p-8">
            <img src="${currentCall.participant.avatar}" alt="${currentCall.participant.name}" 
                 class="w-32 h-32 rounded-full border-4 border-purple-400 pulsing-avatar mb-6"/>
            <h1 class="text-4xl font-bold">${currentCall.participant.name}</h1>
            <p class="text-xl text-gray-400 mt-2">Cuộc gọi đến...</p>
            <div class="absolute bottom-16 left-1/2 -translate-x-1/2 flex items-center justify-center gap-8">
                <button onclick="endCall()" class="call-button decline-button w-16 h-16 rounded-full flex items-center justify-center transition-all">
                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                </button>
                <button onclick="answerCall()" class="call-button accept-button w-16 h-16 rounded-full flex items-center justify-center transition-all">
                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                </button>
            </div>
        </div>
    `;
}

function renderActiveCall() {
    const isVideoCall = currentCall.type === 'video';
    
    if (isVideoCall) {
        return `
            <div class="w-full h-full relative">
                <!-- Friend's Video Feed -->
                <div class="w-full h-full bg-cover bg-center" 
                     style="background-image: url('https://placehold.co/1920x1080/8A2BE2/FFFFFF?text=Cosmo%27s+Feed')">
                </div>

                <!-- Call Info Overlay -->
                <div class="absolute top-4 left-1/2 -translate-x-1/2 text-center text-white p-3 rounded-xl glass-pane">
                    <h2 class="text-xl font-bold">${currentCall.participant.name}</h2>
                    <p class="text-md text-gray-300 call-timer">${formatCallTime(currentCall.elapsedTime)}</p>
                </div>

                <!-- Your Video Feed -->
                <div class="absolute bottom-32 sm:bottom-24 right-4 w-1/3 max-w-[250px] aspect-video rounded-lg overflow-hidden glass-pane border-2 border-blue-400">
                    <div class="w-full h-full bg-cover bg-center"
                         style="background-image: url('https://placehold.co/640x360/4F46E5/FFFFFF?text=Your+Feed')">
                    </div>
                </div>
                
                <!-- Call Controls -->
                <div class="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex items-center justify-center gap-3 p-4 rounded-full glass-pane bg-black/60 backdrop-blur-md border border-white/10" style="position: fixed; bottom: 32px; left: 48%; transform: translateX(-50%); z-index: 9999;">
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
                    <button onclick="endCall()" class="call-button decline-button w-14 h-14 rounded-full flex items-center justify-center transition-all mx-1">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                        </svg>
                    </button>
                    <button onclick="addParticipant()" class="call-button control-button w-12 h-12 rounded-full flex items-center justify-center transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                            <circle cx="8.5" cy="7" r="4"/>
                            <line x1="20" y1="8" x2="20" y2="14"/>
                            <line x1="17" y1="11" x2="23" y2="11"/>
                        </svg>
                    </button>
                    <button onclick="shareScreen()" class="call-button control-button w-12 h-12 rounded-full flex items-center justify-center transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                            <path d="M12 18v-6M9 15l3-3 3 3"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    } else {
        // Voice call UI
        return `
            <div class="w-full h-full flex flex-col items-center justify-center text-white text-center p-8 relative">
                <img src="${currentCall.participant.avatar}" alt="${currentCall.participant.name}" 
                     class="w-32 h-32 rounded-full border-4 border-green-400 mb-6"/>
                <h1 class="text-4xl font-bold">${currentCall.participant.name}</h1>
                <p class="text-xl text-gray-300 mt-2 call-timer">${formatCallTime(currentCall.elapsedTime)}</p>
                <p class="text-md text-gray-400 mt-1">Cuộc gọi thoại</p>
                
                <!-- Call Controls -->
                <div class="absolute bottom-16 left-1/2 transform -translate-x-1/2 flex items-center justify-center gap-4 p-4 rounded-full glass-pane bg-black/60 backdrop-blur-md border border-white/10" style="position: fixed; bottom: 64px; left: 50%; transform: translateX(-50%); z-index: 9999;">
                    <button onclick="toggleMute()" class="call-button control-button w-12 h-12 rounded-full flex items-center justify-center transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 1v6m0 6v6"/>
                            <circle cx="12" cy="12" r="4"/>
                        </svg>
                    </button>
                    <button onclick="endCall()" class="call-button decline-button w-14 h-14 rounded-full flex items-center justify-center transition-all mx-1">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                        </svg>
                    </button>
                    <button onclick="addParticipant()" class="call-button control-button w-12 h-12 rounded-full flex items-center justify-center transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                            <circle cx="8.5" cy="7" r="4"/>
                            <line x1="20" y1="8" x2="20" y2="14"/>
                            <line x1="17" y1="11" x2="23" y2="11"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }
}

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
    currentCall.isMuted = !currentCall.isMuted;
    console.log('Microphone', currentCall.isMuted ? 'muted' : 'unmuted');
    
    // Update button visual state
    updateCallControlButtons();
    
    // Show notification
    showCallNotification(
        currentCall.isMuted ? 'Microphone muted' : 'Microphone unmuted',
        currentCall.isMuted ? 'error' : 'success'
    );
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
    window.location.href = 'pages/login.html';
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