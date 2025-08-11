// --- Global Variables ---
let map;
let currentUser = null;
let userMarker = null;
let friendMarkers = [];
let precisionGPS = null; // High-precision geolocation instance
let accuracyCircle = null; // Accuracy indicator on map
let trackingWatchId = null; // Watch ID for continuous tracking
let isTrackingEnabled = false; // Tracking state
let lastLocationUpdate = null; // Last successful location update

// --- Page Initialization ---
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Maps page loaded, initializing...');
    
    try {
        // Initialize cosmic background
        initCosmicBackground();
        
        // Initialize user menu
        initUserMenu();
        
        // Load user profile first
        await loadCurrentUserProfile();
        
        // Initialize OpenStreetMap
        await initializeMap();
        
        // Load nearby users
        await loadNearbyUsers();
        
        console.log('All initialization complete!');
    } catch (error) {
        console.error('Error during initialization:', error);
    }
});

// --- Load Current User Profile ---
async function loadCurrentUserProfile() {
    console.log('Loading current user profile for maps...');
    try {
        const token = localStorage.getItem('token');
        
        if (!token) {
            console.log('No token found, redirecting to login');
            window.location.href = '/pages/login.html';
            return;
        }
        
        if (typeof ApiClient === 'undefined') {
            console.error('ApiClient not loaded!');
            return;
        }
        
        const api = new ApiClient();
        const response = await api.request('/auth/me');
        
        if (response.success && response.user) {
            console.log('User data received:', response.user);
            currentUser = response.user;
            updateUserProfile(response.user);
        } else {
            console.error('Failed to load user profile:', response);
            localStorage.removeItem('token');
            window.location.href = '/pages/login.html';
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
        localStorage.removeItem('token');
        window.location.href = '/pages/login.html';
    }
}

// --- Update User Profile in UI ---
function updateUserProfile(user) {
    console.log('Updating user profile in UI:', user);
    
    const fullName = `${user.firstName} ${user.lastName}`;
    const username = `@${user.username}`;
    
    // Update user name in sidebar
    const userNameElement = document.querySelector('aside h3');
    if (userNameElement) {
        userNameElement.textContent = fullName;
    }
    
    // Update username in sidebar
    const usernameElement = document.querySelector('aside p');
    if (usernameElement && usernameElement.textContent.includes('@')) {
        usernameElement.textContent = username;
    }
    
    // Update avatar
    const avatarElement = document.querySelector('aside img[alt="User Avatar"]');
    if (avatarElement) {
        if (user.avatar && user.avatar.startsWith('http')) {
            avatarElement.src = user.avatar;
        } else {
            const firstLetter = user.firstName[0].toUpperCase();
            avatarElement.src = `https://placehold.co/48x48/4F46E5/FFFFFF?text=${firstLetter}`;
        }
        avatarElement.alt = fullName;
    }
}

// --- Navigation Functions ---
function navigateTo(page) {
    const pages = {
        'home': '../home.html',
        'discovery': '../discovery.html',
        'messages': '../messages.html',
        'maps': '../pages/maps.html',
        'settings': '../settings.html',
        'profile': '../profile.html',
        'calls': '../calls.html'
    };
    
    if (pages[page]) {
        window.location.href = pages[page];
    }
}

// --- User Menu Functions ---
function initUserMenu() {
    // Make functions globally available
    window.toggleUserMenu = toggleUserMenu;
    window.handleLogout = handleLogout;
    window.navigateTo = navigateTo;
    
    // Close user menu when clicking outside
    document.addEventListener('click', function(event) {
        const userMenu = document.getElementById('userMenu');
        const userMenuTrigger = event.target.closest('[onclick*="toggleUserMenu"]');
        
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
    if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
        localStorage.removeItem('token');
        sessionStorage.clear();
        window.location.href = '/pages/login.html';
    }
}

// Handle location success callback
function handleLocationSuccess(position, isInitial = false) {
    if (!position || !position.coords) return;
    
    const { latitude, longitude, accuracy } = position.coords;
    
    // Update map view and marker
    if (map) {
        map.setView([latitude, longitude], isInitial ? 17 : map.getZoom());
        addUserMarker(latitude, longitude, accuracy);
    }
    
    // Update status
    const statusMsg = `📍 Vị trí: ${getAccuracyDescription(accuracy)} (±${accuracy.toFixed(1)}m)`;
    showLocationStatus(statusMsg, accuracy <= 10 ? 'success' : 'warning');
    
    // Update location on server
    updateLocationOnServer(position);
    
    console.log('📍 Location updated:', { latitude, longitude, accuracy });
}

// --- Map Initialization ---
async function initializeMap() {
    try {
        console.log('Initializing OpenStreetMap with high-precision location...');
        
        if (typeof L === 'undefined') {
            console.error('Leaflet library not loaded!');
            return;
        }
        
        const mapContainer = document.getElementById('map');
        if (!mapContainer) {
            console.error('Map container not found!');
            return;
        }
        
        // Initialize precision geolocation system
        precisionGeo = new PrecisionGeolocation();
        
        // Default location (Ho Chi Minh City)
        const defaultLat = 10.762622;
        const defaultLng = 106.660172;
        
        // Initialize the map
        map = L.map('map', {
            zoomControl: false
        }).setView([defaultLat, defaultLng], 13);

        // Add OpenStreetMap tiles with dark theme
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            subdomains: 'abcd',
            maxZoom: 19
        }).addTo(map);

        // Add zoom control
        L.control.zoom({
            position: 'bottomright'
        }).addTo(map);
        
        // Add custom controls
        addAccuracyControl();
        addTrackingControls();

        // Initialize precision geolocation
        precisionGPS = new PrecisionGeolocation({
            enableHighAccuracy: true,
            timeout: 60000,
            maximumAge: 30000,
            desiredAccuracy: 5,
            maxRetries: 3
        });

        // Get initial location with high precision
        try {
            const position = await precisionGPS.getHighPrecisionLocation();
            handleLocationSuccess(position, true);
        } catch (error) {
            console.error('Failed to get initial location:', error);
            showLocationStatus('Không thể lấy vị trí ban đầu', 'error');
        }

        console.log('Map initialized successfully with precision tracking');
    } catch (error) {
        console.error('Error initializing map:', error);
        showLocationError(error.message);
    }
}

// --- Load Nearby Users ---
async function loadNearbyUsers() {
    try {
        if (!currentUser) return;
        
        const api = new ApiClient();
        const response = await api.request('/maps/nearby-users');
        
        if (response.success && response.users) {
            console.log('Nearby users loaded:', response.users.length);
            // Clear existing friend markers
            friendMarkers.forEach(marker => map.removeLayer(marker));
            friendMarkers = [];
            
            // Add friend markers to map
            response.users.forEach(user => {
                addFriendMarker(user);
            });
            
            // Update friends list in UI
            updateFriendsList(response.users);
        }
    } catch (error) {
        console.error('Error loading nearby users:', error);
        // Show demo data if API fails
        loadDemoFriends();
    }
}

// --- Add User Marker with High Precision ---
function addUserMarker(lat, lng, accuracy = null) {
    if (userMarker) {
        map.removeLayer(userMarker);
    }

    // Remove old accuracy circle
    if (accuracyCircle) {
        map.removeLayer(accuracyCircle);
    }

    const userIcon = L.divIcon({
        className: 'custom-user-marker',
        html: `<div style="width: 48px; height: 48px; border-radius: 50%; background: #4F46E5; border: 4px solid white; box-shadow: 0 4px 6px rgba(0,0,0,0.1); display: flex; align-items: center; justify-content: center;">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>`,
        iconSize: [48, 48],
        iconAnchor: [24, 24]
    });

    userMarker = L.marker([lat, lng], { icon: userIcon }).addTo(map);
    
    // Add accuracy circle if available
    if (accuracy && accuracy < 1000) { // Only show if accuracy is reasonable
        const color = getAccuracyColor(accuracy);
        accuracyCircle = L.circle([lat, lng], {
            color: color,
            fillColor: color,
            fillOpacity: 0.1,
            radius: accuracy,
            weight: 2,
            dashArray: '5, 10'
        }).addTo(map);
    }
    
    // Add popup with location info
    const popupContent = `
        <div style="text-align: center; font-family: system-ui;">
            <strong>📍 Vị trí của bạn</strong><br>
            <small>Lat: ${lat.toFixed(6)}</small><br>
            <small>Lng: ${lng.toFixed(6)}</small><br>
            ${accuracy ? `<small>Độ chính xác: ${accuracy.toFixed(1)}m</small><br>` : ''}
            ${accuracy ? `<small>Chất lượng: ${getAccuracyDescription(accuracy)}</small>` : ''}
        </div>
    `;
    
    userMarker.bindPopup(popupContent);
    
    console.log('✅ User marker updated:', { lat, lng, accuracy });
}

// --- Start High-Precision Tracking ---
async function startHighPrecisionTracking() {
    if (!precisionGeo) {
        console.error('Precision geolocation not initialized');
        return;
    }

    // Show loading indicator
    showLocationStatus('🎯 Đang xác định vị trí chính xác...', 'info');
    
    try {
        // Check permissions first
        await precisionGeo.requestLocationPermission();
        
        // Set up callbacks
        precisionGeo.callbacks.onPositionUpdate = (position) => {
            const { latitude, longitude, accuracy } = position.coords;
            
            // Update map view and marker
            map.setView([latitude, longitude], 17);
            addUserMarker(latitude, longitude, accuracy);
            
            // Update status
            const statusMsg = `📍 Vị trí: ${getAccuracyDescription(accuracy)} (±${accuracy.toFixed(1)}m)`;
            showLocationStatus(statusMsg, accuracy <= 10 ? 'success' : 'warning');
            
            // Update user location on server
            updateUserLocationOnServer(latitude, longitude, accuracy);
        };
        
        precisionGeo.callbacks.onAccuracyChange = (accuracy) => {
            console.log('🎯 Độ chính xác cập nhật:', accuracy);
            updateAccuracyDisplay(accuracy);
        };
        
        precisionGeo.callbacks.onError = (error) => {
            console.error('❌ Lỗi định vị:', error);
            showLocationStatus(`❌ ${error.message}`, 'error');
        };
        
        // Start high-precision tracking
        await precisionGeo.getHighPrecisionLocation({
            desiredAccuracy: 5, // 5 meters desired
            timeout: 30000,
            retryAttempts: 3,
            useWatchPosition: true
        });
        
    } catch (error) {
        console.error('Failed to start precision tracking:', error);
        showLocationError(error.message);
        
        // Fallback to standard geolocation
        fallbackToStandardLocation();
    }
}

// --- Fallback to Standard Location ---
function fallbackToStandardLocation() {
    console.log('🔄 Falling back to standard geolocation...');
    showLocationStatus('📍 Sử dụng định vị tiêu chuẩn...', 'info');
    
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude, accuracy } = position.coords;
                console.log('Standard location obtained:', latitude, longitude, accuracy);
                map.setView([latitude, longitude], 15);
                addUserMarker(latitude, longitude, accuracy);
                showLocationStatus('📍 Vị trí xác định (tiêu chuẩn)', 'warning');
            },
            (error) => {
                console.error('Standard geolocation also failed:', error);
                showLocationStatus('❌ Không thể xác định vị trí', 'error');
            }
        );
    }
}

// --- Add Accuracy Control ---
function addAccuracyControl() {
    const accuracyControl = L.Control.extend({
        options: {
            position: 'topright'
        },
        onAdd: function(map) {
            const div = L.DomUtil.create('div', 'leaflet-control-accuracy');
            div.innerHTML = `
                <div id="accuracy-display" style="
                    background: rgba(0,0,0,0.8);
                    color: white;
                    padding: 8px 12px;
                    border-radius: 6px;
                    font-size: 12px;
                    font-family: system-ui;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                    min-width: 120px;
                    text-align: center;
                    display: none;
                ">
                    <div id="accuracy-text">Đang xác định...</div>
                    <div id="accuracy-bar" style="
                        width: 100%;
                        height: 4px;
                        background: #333;
                        border-radius: 2px;
                        margin-top: 4px;
                        overflow: hidden;
                    ">
                        <div id="accuracy-progress" style="
                            height: 100%;
                            background: #4F46E5;
                            width: 0%;
                            transition: all 0.3s ease;
                        "></div>
                    </div>
                </div>
            `;
            
            L.DomEvent.disableClickPropagation(div);
            return div;
        }
    });
    
    new accuracyControl().addTo(map);
}

// --- Update Accuracy Display ---
function updateAccuracyDisplay(accuracy) {
    const display = document.getElementById('accuracy-display');
    const text = document.getElementById('accuracy-text');
    const progress = document.getElementById('accuracy-progress');
    
    if (!display || !text || !progress) return;
    
    display.style.display = 'block';
    text.textContent = `±${accuracy.toFixed(1)}m - ${getAccuracyDescription(accuracy)}`;
    
    // Update progress bar (inverse of accuracy - lower is better)
    const maxAccuracy = 100;
    const progressPercentage = Math.max(0, 100 - (accuracy / maxAccuracy * 100));
    progress.style.width = progressPercentage + '%';
    progress.style.background = getAccuracyColor(accuracy);
}

// --- Get Accuracy Color ---
function getAccuracyColor(accuracy) {
    if (accuracy <= 5) return '#10B981'; // Green - Very accurate
    if (accuracy <= 10) return '#059669'; // Dark green - High accuracy  
    if (accuracy <= 25) return '#F59E0B'; // Yellow - Moderate accuracy
    if (accuracy <= 50) return '#F97316'; // Orange - Low accuracy
    return '#EF4444'; // Red - Poor accuracy
}

// --- Get Accuracy Description ---
function getAccuracyDescription(accuracy) {
    if (accuracy <= 5) return 'Rất chính xác';
    if (accuracy <= 10) return 'Chính xác cao';
    if (accuracy <= 25) return 'Chính xác';
    if (accuracy <= 50) return 'Chính xác vừa';
    if (accuracy <= 100) return 'Chính xác thấp';
    return 'Kém chính xác';
}

// --- Show Location Status ---
function showLocationStatus(message, type = 'info') {
    // Remove existing status
    const existingStatus = document.getElementById('location-status');
    if (existingStatus) {
        existingStatus.remove();
    }
    
    // Create status element
    const status = document.createElement('div');
    status.id = 'location-status';
    status.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${type === 'success' ? '#10B981' : type === 'error' ? '#EF4444' : type === 'warning' ? '#F59E0B' : '#6366F1'};
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        font-family: system-ui;
        font-size: 14px;
        z-index: 10000;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        max-width: 90vw;
        text-align: center;
    `;
    status.textContent = message;
    
    document.body.appendChild(status);
    
    // Auto-remove after delay
    if (type === 'success' || type === 'info') {
        setTimeout(() => {
            if (status.parentNode) {
                status.remove();
            }
        }, type === 'success' ? 3000 : 5000);
    }
}

// --- Show Location Error ---
function showLocationError(errorMessage) {
    showLocationStatus(errorMessage, 'error');
    
    // Also show in sidebar if available
    const sidebar = document.querySelector('aside');
    if (sidebar) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'bg-red-500/20 border border-red-500/50 rounded-lg p-4 mb-4';
        errorDiv.innerHTML = `
            <h4 class="text-red-400 font-semibold mb-2">⚠️ Lỗi định vị</h4>
            <p class="text-sm text-gray-300 mb-3">${errorMessage}</p>
            <button onclick="retryLocation()" class="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm">
                🔄 Thử lại
            </button>
        `;
        sidebar.insertBefore(errorDiv, sidebar.firstChild);
    }
}

// --- Retry Location ---
function retryLocation() {
    // Remove error display
    const errorDiv = document.querySelector('.bg-red-500\\/20');
    if (errorDiv) {
        errorDiv.remove();
    }
    
    // Restart tracking
    startHighPrecisionTracking();
}

// --- Update User Location on Server ---
async function updateUserLocationOnServer(latitude, longitude, accuracy) {
    try {
        if (!currentUser) return;
        
        const api = new ApiClient();
        await api.request('/maps/update-location', {
            method: 'POST',
            body: JSON.stringify({
                latitude,
                longitude,
                accuracy,
                timestamp: Date.now()
            })
        });
        
        console.log('📡 Location updated on server');
    } catch (error) {
        console.error('Failed to update location on server:', error);
        // Don't show error to user for this background operation
    }
}

// --- Add User Marker ---
function addUserMarker(lat, lng) {
    if (userMarker) {
        map.removeLayer(userMarker);
    }

    const userIcon = L.divIcon({
        className: 'custom-user-marker',
        html: `<div style="width: 48px; height: 48px; border-radius: 50%; background: #4F46E5; border: 4px solid white; box-shadow: 0 4px 6px rgba(0,0,0,0.1); display: flex; align-items: center; justify-content: center;">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>`,
        iconSize: [48, 48],
        iconAnchor: [24, 24]
    });

    userMarker = L.marker([lat, lng], { icon: userIcon })
        .addTo(map)
        .bindPopup('Vị trí của bạn');
}

// --- Add Friend Marker ---
function addFriendMarker(friend) {
    if (!friend.location) return;

    const { latitude, longitude } = friend.location;
    const avatar = friend.avatar || `https://placehold.co/40x40/4F46E5/FFFFFF?text=${friend.firstName[0]}`;
    
    const friendIcon = L.divIcon({
        className: 'custom-friend-marker',
        html: `<div style="width: 40px; height: 40px; border-radius: 50%; background: #8B5CF6; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.1); overflow: hidden;">
                <img src="${avatar}" alt="${friend.firstName}" style="width: 100%; height: 100%; object-fit: cover;">
              </div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20]
    });

    const marker = L.marker([latitude, longitude], { icon: friendIcon })
        .addTo(map)
        .bindPopup(`
            <div style="text-align: center; padding: 8px;">
                <img src="${avatar}" alt="${friend.firstName}" style="width: 48px; height: 48px; border-radius: 50%; margin-bottom: 8px; object-fit: cover;">
                <h3 style="margin: 0; font-weight: 600;">${friend.firstName} ${friend.lastName}</h3>
                <p style="margin: 4px 0; color: #666; font-size: 14px;">@${friend.username}</p>
                ${friend.distance ? `<p style="margin: 4px 0; color: #999; font-size: 12px;">${friend.distance.toFixed(1)}km từ bạn</p>` : ''}
            </div>
        `);

    friendMarkers.push(marker);
}

// --- Update Friends List ---
function updateFriendsList(friends) {
    const friendsList = document.getElementById('friends-list');
    if (!friendsList) return;
    
    friendsList.innerHTML = '';
    
    if (friends.length === 0) {
        friendsList.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">Không có bạn bè nào gần đây</p>';
        return;
    }
    
    friends.forEach(friend => {
        const friendElement = createFriendElement(friend);
        friendsList.appendChild(friendElement);
    });
}

// --- Create Friend Element ---
function createFriendElement(friend) {
    const div = document.createElement('div');
    div.style.cssText = `
        display: flex; 
        align-items: center; 
        padding: 12px; 
        margin-bottom: 8px; 
        background: rgba(255,255,255,0.1); 
        border-radius: 12px; 
        cursor: pointer;
    `;
    
    const avatar = friend.avatar || `https://placehold.co/48x48/4F46E5/FFFFFF?text=${friend.firstName[0]}`;
    const distance = friend.distance ? `${friend.distance.toFixed(1)}km` : 'Gần đây';
    
    div.innerHTML = `
        <img src="${avatar}" alt="${friend.firstName}" style="width: 48px; height: 48px; border-radius: 50%; margin-right: 12px; object-fit: cover;">
        <div style="flex: 1;">
            <h4 style="margin: 0; color: white; font-weight: 600;">${friend.firstName} ${friend.lastName}</h4>
            <p style="margin: 4px 0 0 0; color: #ccc; font-size: 14px;">${distance}</p>
        </div>
    `;
    
    div.addEventListener('click', () => {
        if (friend.location) {
            map.setView([friend.location.latitude, friend.location.longitude], 16);
            // Find and open friend's marker popup
            const friendMarker = friendMarkers.find(marker => {
                const pos = marker.getLatLng();
                return Math.abs(pos.lat - friend.location.latitude) < 0.001 && 
                       Math.abs(pos.lng - friend.location.longitude) < 0.001;
            });
            if (friendMarker) {
                friendMarker.openPopup();
            }
        }
    });
    
    return div;
}

// --- Load Demo Friends (fallback) ---
function loadDemoFriends() {
    const demoFriends = [
        {
            firstName: 'Cosmo',
            lastName: 'Explorer',
            username: 'cosmo_explorer',
            avatar: 'https://placehold.co/48x48/8A2BE2/FFFFFF?text=C',
            distance: 2.5,
            location: {
                latitude: 10.762622 + 0.01,
                longitude: 106.660172 + 0.01
            }
        },
        {
            firstName: 'Galaxy',
            lastName: 'Gazer',
            username: 'galaxy_gazer',
            avatar: 'https://placehold.co/48x48/00BFFF/FFFFFF?text=G',
            distance: 1.8,
            location: {
                latitude: 10.762622 - 0.005,
                longitude: 106.660172 + 0.008
            }
        }
    ];
    
    updateFriendsList(demoFriends);
    demoFriends.forEach(friend => {
        addFriendMarker(friend);
    });
}

// --- Cosmic Background ---
function initCosmicBackground() {
    try {
        const canvas = document.getElementById('cosmic-bg');
        if (!canvas || typeof THREE === 'undefined') {
            console.warn('Three.js or canvas not available');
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
        
        const animate = () => {
            requestAnimationFrame(animate);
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

// Map Settings Functions
let currentMapLayer = 'default';
let isLocationSharingEnabled = true;
let mapViewMode = '2D';

function toggleMapSettings() {
    const settingsModal = document.getElementById('mapSettingsModal');
    if (settingsModal) {
        if (settingsModal.style.display === 'none' || !settingsModal.style.display) {
            settingsModal.style.display = 'block';
        } else {
            settingsModal.style.display = 'none';
        }
    }
}

function initializeMapSettings() {
    // Load settings from localStorage
    currentMapLayer = localStorage.getItem('mapLayer') || 'default';
    isLocationSharingEnabled = localStorage.getItem('locationSharing') === 'true';
    mapViewMode = localStorage.getItem('mapViewMode') || '2D';
    
    // Apply saved settings
    updateMapLayer();
    updateLocationSharingUI();
    updateMapViewModeUI();
}

function updateMapLayer() {
    if (!map) return;
    
    // Remove all existing layers
    map.eachLayer((layer) => {
        if (layer instanceof L.TileLayer) {
            map.removeLayer(layer);
        }
    });
    
    // Add selected layer
    let tileLayer;
    switch (currentMapLayer) {
        case 'satellite':
            tileLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                attribution: '&copy; Esri'
            });
            break;
        case 'terrain':
            tileLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenTopoMap'
            });
            break;
        case 'light':
            tileLayer = L.tileLayer('https://cartodb-basemaps-{s}.global.ssl.fastly.net/light_all/{z}/{x}/{y}.png', {
                attribution: '&copy; CartoDB'
            });
            break;
        default: // dark
            tileLayer = L.tileLayer('https://cartodb-basemaps-{s}.global.ssl.fastly.net/dark_all/{z}/{x}/{y}.png', {
                attribution: '&copy; CartoDB'
            });
    }
    
    tileLayer.addTo(map);
    localStorage.setItem('mapLayer', currentMapLayer);
}

function changeMapLayer(layer) {
    currentMapLayer = layer;
    updateMapLayer();
    
    // Update UI
    document.querySelectorAll('.layer-option').forEach(option => {
        option.classList.remove('active');
    });
    document.querySelector(`[data-layer="${layer}"]`).classList.add('active');
}

function toggleLocationSharing() {
    isLocationSharingEnabled = !isLocationSharingEnabled;
    localStorage.setItem('locationSharing', isLocationSharingEnabled.toString());
    updateLocationSharingUI();
    
    if (isLocationSharingEnabled) {
        showNotification('Đã bật chia sẻ vị trí');
        startLocationTracking();
    } else {
        showNotification('Đã tắt chia sẻ vị trí');
        stopLocationTracking();
    }
}

function updateLocationSharingUI() {
    const toggle = document.getElementById('locationSharingToggle');
    if (toggle) {
        toggle.checked = isLocationSharingEnabled;
    }
}

function changeMapViewMode(mode) {
    mapViewMode = mode;
    localStorage.setItem('mapViewMode', mode);
    updateMapViewModeUI();
    
    // Apply view mode changes
    if (mode === '3D') {
        showNotification('Chế độ 3D sẽ được cập nhật trong phiên bản tiếp theo');
    } else {
        showNotification('Đã chuyển sang chế độ 2D');
    }
}

function updateMapViewModeUI() {
    document.querySelectorAll('.view-mode-option').forEach(option => {
        option.classList.remove('active');
    });
    document.querySelector(`[data-view-mode="${mapViewMode}"]`).classList.add('active');
}

let locationWatcher = null;

function startLocationTracking() {
    if (navigator.geolocation && !locationWatcher) {
        locationWatcher = navigator.geolocation.watchPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                // Update user location on map
                if (userMarker) {
                    userMarker.setLatLng([lat, lng]);
                } else {
                    userMarker = L.marker([lat, lng], {
                        icon: L.divIcon({
                            html: '<i class="fas fa-map-marker-alt text-blue-500 text-2xl"></i>',
                            iconSize: [30, 30],
                            className: 'custom-div-icon'
                        })
                    }).addTo(map);
                }
                
                // Send location to server if needed
                // updateUserLocationOnServer(lat, lng);
            },
            (error) => {
                console.error('Geolocation error:', error);
                showNotification('Không thể truy cập vị trí của bạn');
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000
            }
        );
    }
}

// Add tracking control buttons
function addTrackingControls() {
    const TrackingControl = L.Control.extend({
        onAdd: function(map) {
            const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control leaflet-control-custom tracking-controls');
            
            // Toggle tracking button
            const trackingButton = L.DomUtil.create('button', 'tracking-toggle', container);
            trackingButton.innerHTML = '🎯';
            trackingButton.title = 'Bật/tắt theo dõi vị trí liên tục';
            trackingButton.style.cssText = `
                background: ${isTrackingEnabled ? '#4CAF50' : '#2196F3'};
                color: white;
                border: none;
                width: 30px;
                height: 30px;
                cursor: pointer;
                border-radius: 2px;
                font-size: 14px;
                margin-bottom: 2px;
            `;
            
            trackingButton.onclick = function(e) {
                e.preventDefault();
                e.stopPropagation();
                toggleLocationTracking();
            };
            
            // Refresh location button
            const refreshButton = L.DomUtil.create('button', 'location-refresh', container);
            refreshButton.innerHTML = '📍';
            refreshButton.title = 'Cập nhật vị trí ngay';
            refreshButton.style.cssText = `
                background: #FF9800;
                color: white;
                border: none;
                width: 30px;
                height: 30px;
                cursor: pointer;
                border-radius: 2px;
                font-size: 14px;
            `;
            
            refreshButton.onclick = function(e) {
                e.preventDefault();
                e.stopPropagation();
                refreshCurrentLocation();
            };
            
            L.DomEvent.disableClickPropagation(container);
            return container;
        },
        
        onRemove: function(map) {}
    });
    
    new TrackingControl({ position: 'topleft' }).addTo(map);
}

// Toggle continuous location tracking
function toggleLocationTracking() {
    if (isTrackingEnabled) {
        // Stop tracking
        stopLocationTracking();
        showLocationStatus('Đã tắt theo dõi vị trí', 'info');
    } else {
        // Start tracking
        startContinuousTracking();
        showLocationStatus('Bắt đầu theo dõi vị trí liên tục', 'success');
    }
    
    // Update button appearance
    updateTrackingButton();
}

// Start continuous location tracking
async function startContinuousTracking() {
    if (!precisionGPS || isTrackingEnabled) return;
    
    try {
        isTrackingEnabled = true;
        
        // Start continuous tracking with callback
        trackingWatchId = await precisionGPS.startContinuousTracking(
            (position) => {
                handleLocationSuccess(position, false);
                updateLocationOnServer(position);
            },
            (error) => {
                console.error('Continuous tracking error:', error);
                showLocationStatus('Lỗi theo dõi vị trí: ' + error.message, 'error');
            }
        );
        
        console.log('Continuous tracking started with ID:', trackingWatchId);
    } catch (error) {
        console.error('Failed to start continuous tracking:', error);
        isTrackingEnabled = false;
        showLocationStatus('Không thể bắt đầu theo dõi: ' + error.message, 'error');
    }
}

// Refresh current location manually
async function refreshCurrentLocation() {
    if (!precisionGPS) return;
    
    try {
        showLocationStatus('Đang cập nhật vị trí...', 'info');
        const position = await precisionGPS.getHighPrecisionLocation();
        handleLocationSuccess(position, true);
        updateLocationOnServer(position);
        showLocationStatus('Vị trí đã được cập nhật', 'success');
    } catch (error) {
        console.error('Failed to refresh location:', error);
        showLocationStatus('Không thể cập nhật vị trí: ' + error.message, 'error');
    }
}

// Update tracking button appearance
function updateTrackingButton() {
    const button = document.querySelector('.tracking-toggle');
    if (button) {
        button.style.background = isTrackingEnabled ? '#4CAF50' : '#2196F3';
        button.title = isTrackingEnabled ? 'Tắt theo dõi vị trí liên tục' : 'Bật theo dõi vị trí liên tục';
    }
}

// Update location on server
async function updateLocationOnServer(position) {
    if (!position || !currentUser) return;
    
    try {
        const token = localStorage.getItem('token');
        if (!token) return;
        
        const locationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp || Date.now()
        };
        
        // Add optional data if available
        if (position.coords.altitude !== null) {
            locationData.altitude = position.coords.altitude;
        }
        if (position.coords.altitudeAccuracy !== null) {
            locationData.altitudeAccuracy = position.coords.altitudeAccuracy;
        }
        if (position.coords.heading !== null) {
            locationData.heading = position.coords.heading;
        }
        if (position.coords.speed !== null) {
            locationData.speed = position.coords.speed;
        }
        
        const response = await fetch('http://localhost:3000/api/maps/update-location', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(locationData)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const result = await response.json();
        console.log('Location updated on server:', result);
        
        lastLocationUpdate = new Date();
    } catch (error) {
        console.error('Failed to update location on server:', error);
    }
}

function stopLocationTracking() {
    if (trackingWatchId !== null) {
        navigator.geolocation.clearWatch(trackingWatchId);
        trackingWatchId = null;
    }
    
    if (precisionGPS) {
        precisionGPS.stopTracking();
    }
    
    isTrackingEnabled = false;
    updateTrackingButton();
}

function resetMapSettings() {
    currentMapLayer = 'default';
    isLocationSharingEnabled = true;
    mapViewMode = '2D';
    
    localStorage.removeItem('mapLayer');
    localStorage.removeItem('locationSharing');
    localStorage.removeItem('mapViewMode');
    
    updateMapLayer();
    updateLocationSharingUI();
    updateMapViewModeUI();
    
    showNotification('Đã đặt lại cài đặt bản đồ về mặc định');
}
