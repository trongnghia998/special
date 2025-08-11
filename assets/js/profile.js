// --- Global Variables ---
let currentUser = null;

// --- Page Initialization ---
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Profile page loaded, initializing...');
    
    try {
        // Initialize cosmic background
        initCosmicBackground();
        
        // Initialize user menu
        initUserMenu();
        
        // Load user profile
        await loadCurrentUserProfile();
        
        console.log('All initialization complete!');
    } catch (error) {
        console.error('Error during initialization:', error);
    }
});

// --- Load Current User Profile ---
async function loadCurrentUserProfile() {
    console.log('Loading current user profile...');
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
            currentUser = response.user;
            console.log('Current user loaded:', currentUser);
            updateUserInterface(currentUser);
        } else {
            console.error('Failed to load user:', response.message);
            // window.location.href = '/login.html';
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
        // window.location.href = '/login.html';
    }
}

// --- Update User Interface ---
function updateUserInterface(user) {
    console.log('Updating user interface with:', user);
    
    // Update user info in sidebar
    const userAvatar = document.querySelector('img[alt="User Avatar"]');
    const userName = document.querySelector('h3.font-bold.text-lg.text-white');
    const userHandle = document.querySelector('p.text-sm.text-gray-400');
    
    if (userAvatar && user.avatar) {
        userAvatar.src = user.avatar;
    }
    
    if (userName) {
        userName.textContent = user.fullName || `${user.firstName} ${user.lastName}`;
    }
    
    if (userHandle && user.username) {
        userHandle.textContent = `@${user.username}`;
    }
    
    // Update profile page content
    const profileAvatar = document.querySelector('img[alt="User Avatar"]');
    const profileName = document.querySelector('h2.text-2xl.sm\\:text-3xl.font-bold.text-white');
    const profileHandle = document.querySelector('p.text-sm.text-gray-400');
    
    if (profileAvatar && user.avatar) {
        profileAvatar.src = user.avatar;
    }
    
    if (profileName) {
        profileName.textContent = user.fullName || `${user.firstName} ${user.lastName}`;
    }
    
    if (profileHandle && user.username) {
        profileHandle.textContent = `@${user.username}`;
    }
}

// --- Navigation Functions ---
function navigateTo(page) {
    const pages = {
        'home': '/home.html',
        'discovery': '/discovery.html',
        'messages': '/messages.html',
        'maps': '/maps.html',
        'settings': '/settings.html',
        'profile': '/profile.html',
        'calls': '/calls.html'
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
// --- Cosmic Background Initialization ---
function initCosmicBackground() {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 1000);
    camera.position.z = 1;
    const renderer = new THREE.WebGLRenderer({
        canvas: document.getElementById('cosmic-bg'),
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
        // Adjust camera based on scroll position to create a parallax effect
        camera.position.z = 1 + (document.documentElement.scrollTop || document.body.scrollTop) * 0.001;
        renderer.render(scene, camera);
    };
    animate();
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}