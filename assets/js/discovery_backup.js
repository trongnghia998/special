// --- Page Navigation Logic ---
document.addEventListener('DOMContentLoaded', () => {
    const mainNav = document.getElementById('main-nav');
    const navLinks = mainNav.querySelectorAll('.nav-link');
    const pages = document.querySelectorAll('.page-content');
    const mainContent = document.getElementById('main-content');
    const rightSidebar = document.getElementById('right-sidebar');

    // Initialize user menu and load user data
    initUserMenu();
    loadUserData();

    // --- Navigation Logic ---
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetPageId = link.dataset.page;

            // Hide all pages
            pages.forEach(page => page.classList.add('hidden'));

            // Show the target page
            const targetPage = document.getElementById(`page-${targetPageId}`);
            if (targetPage) {
                targetPage.classList.remove('hidden');
            }

            // Update active link style
            navLinks.forEach(navLink => {
                navLink.classList.remove('text-white', 'bg-gray-500/20');
                navLink.classList.add('hover:bg-gray-800/50');
            });
            link.classList.add('text-white', 'bg-gray-500/20');
            link.classList.remove('hover:bg-gray-800/50');
            
            // Adjust layout for Maps page
            if (targetPageId === 'maps') {
                mainContent.classList.remove('lg:col-span-5');
                mainContent.classList.add('lg:col-span-9');
                rightSidebar.classList.add('hidden');
            } else {
                mainContent.classList.remove('lg:col-span-9');
                mainContent.classList.add('lg:col-span-5');
                rightSidebar.classList.remove('hidden');
            }
        });
    });
});


// --- 3D Cosmic Background Script ---
// This part of the script runs after the main DOM content is loaded.
// It relies on the THREE object being available from the CDN script in the HTML.
function initCosmicBackground() {
    if (typeof THREE === 'undefined') {
        console.warn('Three.js not loaded, skipping cosmic background');
        return;
    }
    
    const canvasElement = document.getElementById('cosmic-bg');
    if (!canvasElement) {
        console.warn('Cosmic background canvas not found');
        return;
    }
    
    try {
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 1000);
        camera.position.z = 1;
        const renderer = new THREE.WebGLRenderer({
            canvas: canvasElement,
            antialias: true,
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

// Initialize cosmic background after everything loads
setTimeout(initCosmicBackground, 100);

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

// Load user data from session
async function loadUserData() {
    try {
        const response = await fetch('/api/auth/me', {
            method: 'GET',
            credentials: 'include'
        });
        
        if (response.ok) {
            const userData = await response.json();
            
            // Update user name
            const userNameElement = document.getElementById('userName');
            if (userNameElement) {
                userNameElement.textContent = userData.fullname || userData.username || 'User';
            }
            
            // Update user handle
            const userHandleElement = document.getElementById('userHandle');
            if (userHandleElement) {
                userHandleElement.textContent = `@${userData.username || 'user'}`;
            }
            
            // Update avatar
            const userAvatarElement = document.getElementById('userAvatar');
            if (userAvatarElement) {
                if (userData.avatar && userData.avatar !== 'default') {
                    userAvatarElement.src = `/uploads/avatars/${userData.avatar}`;
                } else {
                    // Generate avatar based on first letter of name
                    const firstLetter = (userData.fullname || userData.username || 'U').charAt(0).toUpperCase();
                    userAvatarElement.src = `https://placehold.co/48x48/4F46E5/FFFFFF?text=${firstLetter}`;
                }
            }
        } else if (response.status === 401) {
            // User not authenticated, redirect to login
            window.location.href = '/login.html';
        }
    } catch (error) {
        console.error('Error loading user data:', error);
        // Fallback display
        const userNameElement = document.getElementById('userName');
        const userHandleElement = document.getElementById('userHandle');
        if (userNameElement) userNameElement.textContent = 'User';
        if (userHandleElement) userHandleElement.textContent = '@user';
    }
}
