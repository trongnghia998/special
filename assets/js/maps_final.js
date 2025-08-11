// --- Global Variables ---
let map;
let currentUser = null;
let userMarker = null;
let friendMarkers = [];

// --- Page Navigation and User Menu Logic ---
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Maps page loaded, initializing...');
    
    try {
        // Initialize cosmic background
        console.log('1. Initializing cosmic background...');
        initCosmicBackground();
        
        // Initialize user menu
        console.log('2. Initializing user menu...');
        initUserMenu();
        
        // Load user profile first
        console.log('3. Loading user profile...');
        await loadCurrentUserProfile();
        
        // Initialize OpenStreetMap
        console.log('4. Initializing OpenStreetMap...');
        await initializeMap();
        
        // Initialize map controls
        console.log('5. Initializing map controls...');
        initializeMapControls();
        
        // Load nearby users
        console.log('6. Loading nearby users...');
        await loadNearbyUsers();
        
        console.log('All initialization complete!');
    } catch (error) {
        console.error('Error during initialization:', error);
    }
});

// --- OpenStreetMap Integration ---
async function initializeMap() {
    try {
        console.log('Initializing OpenStreetMap...');
        
        // Check if Leaflet is loaded
        if (typeof L === 'undefined') {
            console.error('Leaflet library not loaded!');
            return;
        }
        
        const mapContainer = document.getElementById('map');
        if (!mapContainer) {
            console.error('Map container not found!');
            return;
        }
        
        console.log('Map container found:', mapContainer);
        
        // Default location (Vietnam)
        const defaultLat = 21.0285;
        const defaultLng = 105.8542;
        
        // Initialize the map
        console.log('Creating map instance...');
        map = L.map('map', {
            zoomControl: false
        }).setView([defaultLat, defaultLng], 13);
        
        console.log('Map instance created');

        // Add OpenStreetMap tiles with dark theme
        console.log('Adding map tiles...');
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            subdomains: 'abcd',
            maxZoom: 19
        }).addTo(map);
        
        console.log('Map tiles added');

        // Add custom zoom control
        L.control.zoom({
            position: 'bottomright'
        }).addTo(map);

        // Try to get user's current location
        if (navigator.geolocation) {
            console.log('Getting user location...');
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    console.log('User location obtained:', latitude, longitude);
                    map.setView([latitude, longitude], 15);
                    addUserMarker(latitude, longitude, 'Vị trí của bạn');
                },
                (error) => {
                    console.warn('Could not get user location:', error.message);
                }
            );
        }

        // Add click event listener for map
        map.on('click', onMapClick);
        
        console.log('Map initialized successfully');
    } catch (error) {
        console.error('Error initializing map:', error);
    }
}

function addUserMarker(lat, lng, title) {
    if (userMarker) {
        map.removeLayer(userMarker);
    }

    const userIcon = L.divIcon({
        className: 'custom-user-marker',
        html: '<div class="w-12 h-12 rounded-full bg-indigo-600 border-4 border-white shadow-lg flex items-center justify-center"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg></div>',
        iconSize: [48, 48],
        iconAnchor: [24, 24]
    });

    userMarker = L.marker([lat, lng], { icon: userIcon })
        .addTo(map)
        .bindPopup(title);
}

function addFriendMarker(friend) {
    if (!friend.location) return;

    const { latitude, longitude } = friend.location;
    const friendIcon = L.divIcon({
        className: 'custom-friend-marker',
        html: `<div class="w-10 h-10 rounded-full bg-purple-600 border-3 border-white shadow-lg flex items-center justify-center"><img src="${friend.avatar}" alt="${friend.firstName}" class="w-8 h-8 rounded-full object-cover"></div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20]
    });

    const marker = L.marker([latitude, longitude], { icon: friendIcon })
        .addTo(map)
        .bindPopup(`<div class="text-center"><img src="${friend.avatar}" alt="${friend.firstName}" class="w-12 h-12 rounded-full mx-auto mb-2 object-cover"><h3 class="font-semibold">${friend.firstName} ${friend.lastName}</h3><p class="text-sm text-gray-600">@${friend.username}</p></div>`);

    friendMarkers.push(marker);
}

function onMapClick(e) {
    const { lat, lng } = e.latlng;
    showLocationInfo(lat, lng);
}

function showLocationInfo(lat, lng) {
    const panel = document.getElementById('locationInfoPanel');
    if (panel) {
        const title = document.getElementById('locationTitle');
        const coords = document.getElementById('locationCoords');
        if (title) title.textContent = 'Vị trí đã chọn';
        if (coords) coords.textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        panel.classList.remove('hidden');
    }
}

function hideLocationInfo() {
    const panel = document.getElementById('locationInfoPanel');
    if (panel) panel.classList.add('hidden');
}

// --- Map Controls ---
function initializeMapControls() {
    const shareLocationBtn = document.getElementById('shareLocationBtn');
    if (shareLocationBtn) {
        shareLocationBtn.addEventListener('click', shareMyLocation);
    }
    
    const findFriendsBtn = document.getElementById('findFriendsBtn');
    if (findFriendsBtn) {
        findFriendsBtn.addEventListener('click', findNearbyFriends);
    }
    
    const closeLocationPanel = document.getElementById('closeLocationPanel');
    if (closeLocationPanel) {
        closeLocationPanel.addEventListener('click', hideLocationInfo);
    }
}

async function shareMyLocation() {
    try {
        if (!navigator.geolocation) {
            alert('Geolocation không được hỗ trợ trên trình duyệt này.');
            return;
        }

        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;
            
            try {
                // Update map
                map.setView([latitude, longitude], 15);
                addUserMarker(latitude, longitude, 'Vị trí của bạn');
                await loadNearbyUsers();
                showNotification('Đã chia sẻ vị trí thành công!', 'success');
            } catch (error) {
                console.error('Error sharing location:', error);
                showNotification('Không thể chia sẻ vị trí. Vui lòng thử lại.', 'error');
            }
        }, (error) => {
            console.error('Geolocation error:', error);
            showNotification('Không thể lấy vị trí hiện tại.', 'error');
        });
    } catch (error) {
        console.error('Error in shareMyLocation:', error);
    }
}

async function findNearbyFriends() {
    try {
        await loadNearbyUsers();
        showNotification('Đã cập nhật danh sách bạn bè gần đây!', 'success');
    } catch (error) {
        console.error('Error finding nearby friends:', error);
        showNotification('Không thể tìm bạn bè gần đây.', 'error');
    }
}

// --- Notification System ---
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 z-[10000] p-4 rounded-lg shadow-lg max-w-sm transform transition-all duration-300 translate-x-full`;
    
    switch (type) {
        case 'success':
            notification.classList.add('bg-green-600', 'text-white');
            break;
        case 'error':
            notification.classList.add('bg-red-600', 'text-white');
            break;
        case 'warning':
            notification.classList.add('bg-yellow-600', 'text-white');
            break;
        default:
            notification.classList.add('bg-blue-600', 'text-white');
    }
    
    notification.innerHTML = `
        <div class="flex items-center justify-between">
            <span>${message}</span>
            <button onclick="this.parentElement.parentElement.remove()" class="ml-4 text-white hover:text-gray-300">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.remove('translate-x-full');
    }, 100);
    
    setTimeout(() => {
        notification.classList.add('translate-x-full');
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 300);
    }, 5000);
}

// --- Data Loading Functions ---
async function loadNearbyUsers() {
    try {
        // Clear existing friend markers
        friendMarkers.forEach(marker => map.removeLayer(marker));
        friendMarkers = [];
        
        // Show demo users
        renderDemoUsers();
    } catch (error) {
        console.error('Error loading nearby users:', error);
    }
}

function renderDemoUsers() {
    const demoUsers = [
        {
            _id: 'demo1',
            firstName: 'Cosmo',
            lastName: 'Explorer',
            username: 'cosmo_explorer',
            avatar: 'https://placehold.co/48x48/8A2BE2/FFFFFF?text=C',
            distance: 2.5,
            location: {
                latitude: 21.0285 + 0.01,
                longitude: 105.8542 + 0.01
            }
        },
        {
            _id: 'demo2',
            firstName: 'Galaxy',
            lastName: 'Gazer',
            username: 'galaxy_gazer',
            avatar: 'https://placehold.co/48x48/00BFFF/FFFFFF?text=G',
            distance: 1.8,
            location: {
                latitude: 21.0285 - 0.005,
                longitude: 105.8542 + 0.008
            }
        }
    ];
    
    // Add demo markers
    demoUsers.forEach(user => {
        addFriendMarker(user);
    });
    
    renderNearbyUsers(demoUsers);
}

function renderNearbyUsers(users) {
    const friendsList = document.getElementById('friendsList');
    if (!friendsList) return;
    
    friendsList.innerHTML = '';
    
    if (users.length === 0) {
        friendsList.innerHTML = '<div class="text-center text-gray-400 py-8"><p>Không có bạn bè nào gần đây</p></div>';
        return;
    }
    
    users.forEach(user => {
        const userElement = createNearbyUserElement(user);
        friendsList.appendChild(userElement);
    });
}

function createNearbyUserElement(user) {
    const userDiv = document.createElement('div');
    userDiv.className = 'flex items-center justify-between p-3 hover:bg-gray-700/30 rounded-lg transition-colors cursor-pointer';
    
    const distance = user.distance ? `${user.distance.toFixed(1)}km` : 'Gần đây';
    const avatar = user.avatar || `https://placehold.co/48x48/4F46E5/FFFFFF?text=${user.firstName[0]}`;
    
    userDiv.innerHTML = `
        <div class="flex items-center gap-3">
            <div class="relative">
                <img src="${avatar}" alt="${user.firstName}" class="w-12 h-12 rounded-full object-cover">
                <div class="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-gray-900"></div>
            </div>
            <div>
                <p class="font-semibold text-white">${user.firstName} ${user.lastName}</p>
                <p class="text-sm text-gray-400">${distance}</p>
            </div>
        </div>
    `;
    
    return userDiv;
}

async function loadCurrentUserProfile() {
    console.log('Loading current user profile for maps...');
    try {
        // Use demo user for testing
        const demoUser = {
            firstName: 'Cosmic',
            lastName: 'Explorer',
            username: 'cosmic_user',
            avatar: 'https://placehold.co/48x48/4F46E5/FFFFFF?text=CE'
        };
        currentUser = demoUser;
        updateCurrentUserProfile(demoUser);
        updateUserDropdownMenu(demoUser);
    } catch (error) {
        console.error('Error loading user profile:', error);
    }
}

function updateCurrentUserProfile(user) {
    console.log('Updating maps profile with user:', user);
    
    const fullName = `${user.firstName} ${user.lastName}`;
    const username = `@${user.username}`;
    
    // Update name in sidebar
    const sidebarName = document.querySelector('aside h3');
    if (sidebarName && sidebarName.textContent.includes('Alex Starr')) {
        sidebarName.textContent = fullName;
    }
    
    // Update username in sidebar  
    const sidebarUsername = document.querySelector('aside p.text-gray-400');
    if (sidebarUsername && sidebarUsername.textContent.includes('@alexstarr')) {
        sidebarUsername.textContent = username;
    }
    
    // Update avatar images
    const avatarImages = document.querySelectorAll('img[alt*="User Avatar"]');
    avatarImages.forEach(img => {
        setAvatarWithFallback(img, user.avatar, fullName);
    });
}

function updateUserDropdownMenu(user) {
    const dropdownMenu = document.getElementById('userMenu');
    if (dropdownMenu) {
        const nameElement = dropdownMenu.querySelector('.font-bold, .font-semibold');
        if (nameElement) {
            nameElement.textContent = `${user.firstName} ${user.lastName}`;
        }
        
        const usernameElement = dropdownMenu.querySelector('.text-gray-400, .text-sm');
        if (usernameElement && usernameElement.textContent.includes('@')) {
            usernameElement.textContent = `@${user.username}`;
        }
    }
}

function setAvatarWithFallback(imgElement, avatarUrl, userName) {
    if (!imgElement) return;
    
    if (avatarUrl && avatarUrl.startsWith('http')) {
        imgElement.onload = function() {
            console.log('Avatar loaded successfully:', avatarUrl);
        };
        
        imgElement.onerror = function() {
            const firstLetter = (userName || 'U')[0].toUpperCase();
            imgElement.src = `https://placehold.co/48x48/4F46E5/FFFFFF?text=${firstLetter}`;
        };
        
        imgElement.src = avatarUrl;
    } else {
        const firstLetter = (userName || 'U')[0].toUpperCase();
        imgElement.src = `https://placehold.co/48x48/4F46E5/FFFFFF?text=${firstLetter}`;
    }
    
    imgElement.alt = userName || 'User Avatar';
}

// --- User Menu Functions ---
function initUserMenu() {
    window.toggleUserMenu = function() {
        const userMenu = document.getElementById('userMenu');
        if (userMenu) {
            userMenu.classList.toggle('hidden');
        }
    };
    
    document.addEventListener('click', function(event) {
        const userMenu = document.getElementById('userMenu');
        const userMenuTrigger = event.target.closest('[onclick="toggleUserMenu()"]');
        
        if (userMenu && !userMenu.contains(event.target) && !userMenuTrigger) {
            userMenu.classList.add('hidden');
        }
    });
}

function toggleUserMenu() {
    const userMenu = document.getElementById('userMenu');
    if (userMenu) {
        userMenu.classList.toggle('hidden');
    }
}

function handleLogout() {
    try {
        if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
            localStorage.removeItem('token');
            sessionStorage.clear();
            window.location.href = '/pages/login.html';
        }
    } catch (error) {
        console.error('Error during logout:', error);
        localStorage.removeItem('token');
        window.location.href = '/pages/login.html';
    }
}

// --- Simple Cosmic Background (without Three.js errors) ---
function initCosmicBackground() {
    try {
        const canvas = document.getElementById('cosmic-bg');
        if (!canvas) {
            console.warn('Cosmic background canvas not found');
            return;
        }

        // Simple canvas animation instead of Three.js
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        const stars = [];
        for (let i = 0; i < 200; i++) {
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: Math.random() * 2,
                speed: Math.random() * 0.5
            });
        }
        
        function animate() {
            ctx.fillStyle = 'rgba(9, 10, 15, 0.1)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            ctx.fillStyle = '#ffffff';
            stars.forEach(star => {
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
                ctx.fill();
                
                star.y += star.speed;
                if (star.y > canvas.height) {
                    star.y = 0;
                    star.x = Math.random() * canvas.width;
                }
            });
            
            requestAnimationFrame(animate);
        }
        
        animate();
        
        window.addEventListener('resize', () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        });
        
        console.log('Simple cosmic background initialized');
    } catch (error) {
        console.error('Error initializing cosmic background:', error);
    }
}

// Make functions available globally
window.toggleUserMenu = toggleUserMenu;
window.handleLogout = handleLogout;
window.shareMyLocation = shareMyLocation;
