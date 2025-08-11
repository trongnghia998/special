// Messages Page Controller
document.addEventListener('DOMContentLoaded', function() {
    console.log('Messages page loaded');
    
    // Check authentication
    const token = localStorage.getItem('token');
    if (!token) {
        console.log('No token found, redirecting to login');
        window.location.href = '/pages/login.html';
        return;
    }
    
    // Initialize the page
    initializeMessagesPage();
    
    // Initialize Three.js background
    initThreeJS();
});

async function initializeMessagesPage() {
    try {
        // Initialize API client
        const apiClient = new APIClient();
        
        // Wait for socket to connect
        await waitForSocketConnection();
        
        // Initialize chat manager
        await chatManager.init(apiClient, window.socketClient);
        
        // Load user info
        await loadUserInfo();
        
        console.log('Messages page initialized successfully');
    } catch (error) {
        console.error('Error initializing messages page:', error);
        
        // If there's an auth error, redirect to login
        if (error.message.includes('401') || error.message.includes('token')) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/pages/login.html';
        }
    }
}

function waitForSocketConnection() {
    return new Promise((resolve, reject) => {
        if (window.socketClient.isOnline()) {
            resolve();
            return;
        }

        const timeout = setTimeout(() => {
            reject(new Error('Socket connection timeout'));
        }, 10000);

        window.socketClient.on('connected', () => {
            clearTimeout(timeout);
            resolve();
        });

        window.socketClient.on('connection_error', (error) => {
            clearTimeout(timeout);
            reject(error);
        });
    });
}

async function loadUserInfo() {
    try {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        
        if (user.firstName && user.lastName) {
            // Update navigation
            const navUsername = document.getElementById('nav-username');
            const navAvatar = document.getElementById('nav-user-avatar');
            
            if (navUsername) {
                navUsername.textContent = `${user.firstName} ${user.lastName}`;
            }
            
            if (navAvatar && user.avatar) {
                navAvatar.src = user.avatar;
            }
        }
    } catch (error) {
        console.error('Error loading user info:', error);
    }
}

// User menu functionality
function toggleUserMenu() {
    const menu = document.getElementById('user-menu');
    if (menu) {
        menu.classList.toggle('hidden');
    }
}

// Close user menu when clicking outside
document.addEventListener('click', function(event) {
    const userMenu = document.getElementById('user-menu');
    const userMenuButton = event.target.closest('.relative button');
    
    if (userMenu && !userMenuButton && !userMenu.contains(event.target)) {
        userMenu.classList.add('hidden');
    }
});

// Logout functionality
function logout() {
    // Clear all stored data
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // Disconnect socket
    if (window.socketClient) {
        window.socketClient.disconnect();
    }
    
    // Dispatch logout event
    document.dispatchEvent(new CustomEvent('user_logged_out'));
    
    // Redirect to login page
    window.location.href = '/pages/login.html';
}

// Three.js background animation
function initThreeJS() {
    try {
        const canvas = document.getElementById('bg-canvas');
        if (!canvas) return;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true });
        
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(window.devicePixelRatio);

        // Create particle system for messages theme
        const particleCount = 150;
        const particles = new THREE.BufferGeometry();
        const particleMaterial = new THREE.PointsMaterial({
            color: 0x64ffda,
            size: 3,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending
        });

        const particleVertices = [];
        const particleVelocities = [];
        
        for (let i = 0; i < particleCount; i++) {
            particleVertices.push(
                (Math.random() - 0.5) * 200,
                (Math.random() - 0.5) * 200,
                (Math.random() - 0.5) * 200
            );
            
            particleVelocities.push(
                (Math.random() - 0.5) * 0.01,
                (Math.random() - 0.5) * 0.01,
                (Math.random() - 0.5) * 0.01
            );
        }

        particles.setAttribute('position', new THREE.Float32BufferAttribute(particleVertices, 3));
        const particleSystem = new THREE.Points(particles, particleMaterial);
        scene.add(particleSystem);

        // Create floating message bubbles
        const bubbleCount = 20;
        const bubbles = [];
        
        for (let i = 0; i < bubbleCount; i++) {
            const bubbleGeometry = new THREE.SphereGeometry(0.5 + Math.random() * 1, 16, 16);
            const bubbleMaterial = new THREE.MeshBasicMaterial({
                color: new THREE.Color().setHSL(0.6 + Math.random() * 0.2, 0.5, 0.5),
                transparent: true,
                opacity: 0.1
            });
            
            const bubble = new THREE.Mesh(bubbleGeometry, bubbleMaterial);
            bubble.position.set(
                (Math.random() - 0.5) * 100,
                (Math.random() - 0.5) * 100,
                (Math.random() - 0.5) * 100
            );
            
            bubble.velocity = {
                x: (Math.random() - 0.5) * 0.005,
                y: (Math.random() - 0.5) * 0.005,
                z: (Math.random() - 0.5) * 0.005
            };
            
            bubbles.push(bubble);
            scene.add(bubble);
        }

        camera.position.z = 50;

        // Animation loop
        function animate() {
            requestAnimationFrame(animate);

            // Animate particles
            const positions = particleSystem.geometry.attributes.position.array;
            for (let i = 0; i < particleCount * 3; i += 3) {
                positions[i] += particleVelocities[i / 3 * 3];
                positions[i + 1] += particleVelocities[i / 3 * 3 + 1];
                positions[i + 2] += particleVelocities[i / 3 * 3 + 2];

                // Wrap around
                if (Math.abs(positions[i]) > 100) particleVelocities[i / 3 * 3] *= -1;
                if (Math.abs(positions[i + 1]) > 100) particleVelocities[i / 3 * 3 + 1] *= -1;
                if (Math.abs(positions[i + 2]) > 100) particleVelocities[i / 3 * 3 + 2] *= -1;
            }
            particleSystem.geometry.attributes.position.needsUpdate = true;

            // Animate bubbles
            bubbles.forEach(bubble => {
                bubble.position.x += bubble.velocity.x;
                bubble.position.y += bubble.velocity.y;
                bubble.position.z += bubble.velocity.z;
                
                bubble.rotation.x += 0.01;
                bubble.rotation.y += 0.01;
                
                // Bounce off boundaries
                if (Math.abs(bubble.position.x) > 50) bubble.velocity.x *= -1;
                if (Math.abs(bubble.position.y) > 50) bubble.velocity.y *= -1;
                if (Math.abs(bubble.position.z) > 50) bubble.velocity.z *= -1;
            });

            renderer.render(scene, camera);
        }

        animate();

        // Handle window resize
        window.addEventListener('resize', function() {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
        
    } catch (error) {
        console.error('Error initializing Three.js:', error);
    }
}

// Keyboard shortcuts
document.addEventListener('keydown', function(event) {
    // Ctrl/Cmd + K: Open new chat modal
    if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault();
        showNewChatModal();
    }
    
    // Escape: Close modal
    if (event.key === 'Escape') {
        closeNewChatModal();
    }
});

// Handle browser back/forward
window.addEventListener('popstate', function(event) {
    // Handle navigation state if needed
});

// Page visibility API for better performance
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        // Page is hidden, reduce activity
        console.log('Messages page hidden');
    } else {
        // Page is visible, restore activity
        console.log('Messages page visible');
        
        // Reload chat rooms and messages if needed
        if (chatManager.currentChatRoom) {
            chatManager.loadMessages(chatManager.currentChatRoom._id);
        }
    }
});

// Auto-focus message input when chat is opened
document.addEventListener('chat_opened', function() {
    const messageInput = document.getElementById('message-input');
    if (messageInput) {
        messageInput.focus();
    }
});

// Handle notifications
if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
}

// Show desktop notification for new messages
function showMessageNotification(sender, message) {
    if ('Notification' in window && Notification.permission === 'granted') {
        const notification = new Notification(`Tin nhắn từ ${sender}`, {
            body: message,
            icon: '/assets/images/cosmic-icon.png',
            tag: 'cosmic-message'
        });
        
        notification.onclick = function() {
            window.focus();
            notification.close();
        };
        
        setTimeout(() => notification.close(), 5000);
    }
}

// Service Worker registration for PWA features (optional)
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
        .then(registration => {
            console.log('SW registered:', registration);
        })
        .catch(error => {
            console.log('SW registration failed:', error);
        });
}
