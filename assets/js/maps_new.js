// --- Global Variables ---
let map;
let currentUser = null;
let userMarker = null;
let friendMarkers = [];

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
            window.location.href = '../login.html';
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
            window.location.href = '../login.html';
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
        localStorage.removeItem('token');
        window.location.href = '../login.html';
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
        window.location.href = '../login.html';
    }
}

// --- Map Initialization ---
async function initializeMap() {
    try {
        console.log('Initializing OpenStreetMap...');
        
        if (typeof L === 'undefined') {
            console.error('Leaflet library not loaded!');
            return;
        }
        
        const mapContainer = document.getElementById('map');
        if (!mapContainer) {
            console.error('Map container not found!');
            return;
        }
        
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

        // Try to get user's current location
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    console.log('User location obtained:', latitude, longitude);
                    map.setView([latitude, longitude], 15);
                    addUserMarker(latitude, longitude);
                },
                (error) => {
                    console.warn('Could not get user location:', error.message);
                }
            );
        }

        console.log('Map initialized successfully');
    } catch (error) {
        console.error('Error initializing map:', error);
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
