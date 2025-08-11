// --- Global Variables ---
let map;
let currentUser = null;
let userMarker = null;
let friendMarkers = [];

// --- Page Navigation and User Menu Logic ---
document.addEventListener('DOMContentLoaded', async () => {
    // Initialize cosmic background
    initCosmicBackground();
    
    // Initialize user menu
    initUserMenu();
    
    // Initialize OpenStreetMap
    await initializeMap();
    
    // Initialize map controls
    initializeMapControls();
    
    // Load user profile and data
    await loadCurrentUserProfile();
    await loadNearbyUsers();
});

// --- OpenStreetMap Integration ---
async function initializeMap() {
    try {
        console.log('Initializing OpenStreetMap...');
        
        // Default location (Vietnam)
        const defaultLat = 21.0285;
        const defaultLng = 105.8542;
        
        // Initialize the map
        map = L.map('map', {
            zoomControl: false // We'll add custom controls
        }).setView([defaultLat, defaultLng], 13);

        // Add OpenStreetMap tiles with dark theme
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            subdomains: 'abcd',
            maxZoom: 19
        }).addTo(map);

        // Add custom zoom control in bottom-right
        L.control.zoom({
            position: 'bottomright'
        }).addTo(map);

        // Try to get user's current location
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    console.log('User location obtained:', latitude, longitude);
                    
                    // Center map on user location
                    map.setView([latitude, longitude], 15);
                    
                    // Add user marker
                    addUserMarker(latitude, longitude, 'Vị trí của bạn');
                },
                (error) => {
                    console.warn('Could not get user location:', error.message);
                    // Keep default location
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
    // Remove existing user marker
    if (userMarker) {
        map.removeLayer(userMarker);
    }

    // Create custom icon for user
    const userIcon = L.divIcon({
        className: 'custom-user-marker',
        html: `
            <div class="w-12 h-12 rounded-full bg-indigo-600 border-4 border-white shadow-lg flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                </svg>
            </div>
        `,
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
    
    // Create custom icon for friend
    const friendIcon = L.divIcon({
        className: 'custom-friend-marker',
        html: `
            <div class="w-10 h-10 rounded-full bg-purple-600 border-3 border-white shadow-lg flex items-center justify-center">
                <img src="${friend.avatar}" alt="${friend.firstName}" class="w-8 h-8 rounded-full object-cover">
            </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20]
    });

    const marker = L.marker([latitude, longitude], { icon: friendIcon })
        .addTo(map)
        .bindPopup(`
            <div class="text-center">
                <img src="${friend.avatar}" alt="${friend.firstName}" class="w-12 h-12 rounded-full mx-auto mb-2 object-cover">
                <h3 class="font-semibold">${friend.firstName} ${friend.lastName}</h3>
                <p class="text-sm text-gray-600">@${friend.username}</p>
                ${friend.distance ? `<p class="text-xs text-gray-500">${friend.distance.toFixed(1)}km từ bạn</p>` : ''}
            </div>
        `);

    friendMarkers.push(marker);
}

function onMapClick(e) {
    const { lat, lng } = e.latlng;
    
    // Show location info panel
    showLocationInfo(lat, lng);
}

function showLocationInfo(lat, lng) {
    const panel = document.getElementById('locationInfoPanel');
    const title = document.getElementById('locationTitle');
    const coords = document.getElementById('locationCoords');
    
    title.textContent = 'Vị trí đã chọn';
    coords.textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    
    panel.classList.remove('hidden');
}

function hideLocationInfo() {
    const panel = document.getElementById('locationInfoPanel');
    panel.classList.add('hidden');
}

// --- Map Controls ---
function initializeMapControls() {
    // Share location button
    const shareLocationBtn = document.getElementById('shareLocationBtn');
    shareLocationBtn.addEventListener('click', shareMyLocation);
    
    // Find friends button
    const findFriendsBtn = document.getElementById('findFriendsBtn');
    findFriendsBtn.addEventListener('click', findNearbyFriends);
    
    // Close location panel button
    const closeLocationPanel = document.getElementById('closeLocationPanel');
    closeLocationPanel.addEventListener('click', hideLocationInfo);
}

async function shareMyLocation() {
    try {
        if (!navigator.geolocation) {
            alert('Geolocation không được hỗ trợ trên trình duyệt này.');
            return;
        }

        // Show loading state
        const btn = document.getElementById('shareLocationBtn');
        const originalHTML = btn.innerHTML;
        btn.innerHTML = `
            <svg class="animate-spin" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12a9 9 0 11-6.219-8.56"/>
            </svg>
            Đang chia sẻ...
        `;
        btn.disabled = true;

        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;
            
            try {
                const api = new ApiClient();
                const response = await api.request('/maps/update-location', 'POST', {
                    latitude,
                    longitude
                });

                if (response.success) {
                    console.log('Location shared successfully');
                    
                    // Update map
                    map.setView([latitude, longitude], 15);
                    addUserMarker(latitude, longitude, 'Vị trí của bạn');
                    
                    // Refresh nearby users
                    await loadNearbyUsers();
                    
                    // Show success message
                    showNotification('Đã chia sẻ vị trí thành công!', 'success');
                } else {
                    throw new Error('Failed to share location');
                }
            } catch (error) {
                console.error('Error sharing location:', error);
                showNotification('Không thể chia sẻ vị trí. Vui lòng thử lại.', 'error');
            }
            
            // Restore button
            btn.innerHTML = originalHTML;
            btn.disabled = false;
        }, (error) => {
            console.error('Geolocation error:', error);
            showNotification('Không thể lấy vị trí hiện tại.', 'error');
            
            // Restore button
            btn.innerHTML = originalHTML;
            btn.disabled = false;
        });
    } catch (error) {
        console.error('Error in shareMyLocation:', error);
    }
}

async function findNearbyFriends() {
    try {
        const btn = document.getElementById('findFriendsBtn');
        const originalHTML = btn.innerHTML;
        btn.innerHTML = `
            <svg class="animate-spin" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12a9 9 0 11-6.219-8.56"/>
            </svg>
            Đang tìm...
        `;
        btn.disabled = true;
        
        await loadNearbyUsers();
        
        btn.innerHTML = originalHTML;
        btn.disabled = false;
        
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
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
        const token = localStorage.getItem('token');
        if (!token) return;
        
        const api = new ApiClient();
        const response = await api.request('/maps/nearby-users');
        
        if (response.success && response.users) {
            console.log('Nearby users loaded:', response.users.length);
            renderNearbyUsers(response.users);
            
            // Clear existing friend markers
            friendMarkers.forEach(marker => map.removeLayer(marker));
            friendMarkers = [];
            
            // Add friend markers to map
            response.users.forEach(user => {
                addFriendMarker(user);
            });
        } else {
            // Show demo users if API fails
            renderDemoUsers();
        }
    } catch (error) {
        console.error('Error loading nearby users:', error);
        renderDemoUsers();
    }
}

function renderNearbyUsers(users) {
    const friendsList = document.getElementById('friendsList');
    if (!friendsList) return;
    
    // Clear loading message
    friendsList.innerHTML = '';
    
    if (users.length === 0) {
        friendsList.innerHTML = `
            <div class="text-center text-gray-400 py-8">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mx-auto mb-4 opacity-50">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                    <path d="m22 21-3-3"></path>
                </svg>
                <p>Không có bạn bè nào gần đây</p>
                <p class="text-sm mt-2">Thử chia sẻ vị trí của bạn</p>
            </div>
        `;
        return;
    }
    
    // Add real nearby users
    users.forEach(user => {
        const userElement = createNearbyUserElement(user);
        friendsList.appendChild(userElement);
    });
}

function renderDemoUsers() {
    const friendsList = document.getElementById('friendsList');
    if (!friendsList) return;
    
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
    
    renderNearbyUsers(demoUsers);
    
    // Add demo markers
    demoUsers.forEach(user => {
        addFriendMarker(user);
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
        <button class="p-2 rounded-full hover:bg-blue-500/30 transition-colors" onclick="viewUserOnMap('${user._id}')">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
            </svg>
        </button>
    `;
    
    return userDiv;
}

async function loadCurrentUserProfile() {
    console.log('Loading current user profile for maps...');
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
            currentUser = response.user;
            updateCurrentUserProfile(response.user);
            updateUserDropdownMenu(response.user);
        } else {
            console.error('API response was not successful:', response);
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
    }
}

// Action functions
async function viewUserOnMap(userId) {
    try {
        // Find the user in current nearby users or make API call
        const friendMarker = friendMarkers.find(marker => {
            return marker.options.userId === userId;
        });
        
        if (friendMarker) {
            // Center map on friend's location
            map.setView(friendMarker.getLatLng(), 16);
            friendMarker.openPopup();
        } else {
            // Try to load user location from API
            const api = new ApiClient();
            const response = await api.request(`/users/${userId}/location`);
            
            if (response.success && response.location) {
                const { latitude, longitude } = response.location;
                map.setView([latitude, longitude], 16);
                
                // Add temporary marker
                const tempMarker = L.marker([latitude, longitude])
                    .addTo(map)
                    .bindPopup('Vị trí bạn bè')
                    .openPopup();
                
                // Remove temp marker after 10 seconds
                setTimeout(() => {
                    map.removeLayer(tempMarker);
                }, 10000);
            }
        }
    } catch (error) {
        console.error('Error loading user location:', error);
        showNotification('Không thể tải vị trí của bạn bè', 'error');
    }
}

function updateCurrentUserProfile(user) {
    console.log('Updating maps profile with user:', user);
    
    const fullName = `${user.firstName} ${user.lastName}`;
    const username = `@${user.username}`;
    
    // Find and update all text elements that contain placeholder names
    const textElements = document.querySelectorAll('h3, h2, h4, p, span, a');
    textElements.forEach(element => {
        if (element.textContent.includes('Alex Starr')) {
            element.textContent = element.textContent.replace('Alex Starr', fullName);
            console.log('Replaced Alex Starr with:', fullName, 'in element:', element);
        }
        
        if (element.textContent.includes('@alexstarr')) {
            element.textContent = element.textContent.replace('@alexstarr', username);
        }
    });
    
    // Update avatar images
    const avatarImages = document.querySelectorAll('img');
    avatarImages.forEach(img => {
        if (img.src.includes('placehold.co') && img.alt.includes('User Avatar')) {
            setAvatarWithFallback(img, user.avatar, fullName);
        }
    });
}

function updateUserDropdownMenu(user) {
    console.log('Updating user dropdown menu...');
    
    // Update dropdown trigger avatar
    const dropdownAvatar = document.querySelector('[onclick="toggleUserMenu()"] img');
    if (dropdownAvatar) {
        setAvatarWithFallback(dropdownAvatar, user.avatar, `${user.firstName} ${user.lastName}`);
    }
    
    // Update dropdown menu content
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

// Helper function to handle avatar loading with fallback
function setAvatarWithFallback(imgElement, avatarUrl, userName) {
    if (!imgElement) return;
    
    if (avatarUrl && avatarUrl.startsWith('http')) {
        imgElement.onload = function() {
            console.log('Avatar loaded successfully:', avatarUrl);
        };
        
        imgElement.onerror = function() {
            console.warn('Failed to load avatar, using fallback:', avatarUrl);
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
}

// Toggle user menu dropdown
function toggleUserMenu() {
    const userMenu = document.getElementById('userMenu');
    if (userMenu) {
        userMenu.classList.toggle('hidden');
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

// Make functions available globally
window.toggleUserMenu = toggleUserMenu;
window.handleLogout = handleLogout;
window.shareMyLocation = shareMyLocation;
window.viewUserOnMap = viewUserOnMap;
