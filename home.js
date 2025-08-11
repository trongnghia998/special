// Check authentication on page load
document.addEventListener('DOMContentLoaded', function() {
    console.log('Home page loaded');
    
    // Check if user is authenticated
    const token = localStorage.getItem('token');
    if (!token) {
        console.log('No token found, redirecting to login');
        window.location.href = '/pages/login.html';
        return;
    }
    
    // Initialize the page
    initializePage();
    
    // Initialize Three.js background
    initThreeJS();
});

async function initializePage() {
    try {
        // Initialize API client
        const apiClient = new APIClient();
        
        // Load user info
        await loadUserInfo();
        
        // Initialize posts manager
        postManager.init(apiClient);
        
        // Enable infinite scroll
        postManager.initInfiniteScroll();
        
        console.log('Home page initialized successfully');
    } catch (error) {
        console.error('Error initializing home page:', error);
        // If there's an auth error, redirect to login
        if (error.message.includes('401') || error.message.includes('token')) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/pages/login.html';
        }
    }
}

async function loadUserInfo() {
    try {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        
        if (user.firstName && user.lastName) {
            // Update navigation
            const navUsername = document.getElementById('nav-username');
            const navAvatar = document.getElementById('nav-user-avatar');
            const userAvatar = document.getElementById('user-avatar');
            
            if (navUsername) {
                navUsername.textContent = `${user.firstName} ${user.lastName}`;
            }
            
            if (navAvatar && user.avatar) {
                navAvatar.src = user.avatar;
            }
            
            if (userAvatar && user.avatar) {
                userAvatar.src = user.avatar;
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
    
    // Redirect to login page
    window.location.href = '/pages/login.html';
}

// Image modal functionality
function openImageModal(imageSrc) {
    const modal = document.getElementById('image-modal');
    const modalImage = document.getElementById('modal-image');
    
    if (modal && modalImage) {
        modalImage.src = imageSrc;
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden'; // Prevent scrolling
    }
}

function closeImageModal() {
    const modal = document.getElementById('image-modal');
    if (modal) {
        modal.classList.add('hidden');
        document.body.style.overflow = 'auto'; // Restore scrolling
    }
}

// Close modal with Escape key
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        closeImageModal();
    }
});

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

        // Create starfield
        const starsGeometry = new THREE.BufferGeometry();
        const starsMaterial = new THREE.PointsMaterial({ 
            color: 0xffffff, 
            size: 2,
            transparent: true,
            opacity: 0.8
        });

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

        // Create floating particles
        const particleCount = 200;
        const particles = new THREE.BufferGeometry();
        const particleMaterial = new THREE.PointsMaterial({
            color: 0x64ffda,
            size: 4,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending
        });

        const particleVertices = [];
        const particleVelocities = [];
        
        for (let i = 0; i < particleCount; i++) {
            particleVertices.push(
                (Math.random() - 0.5) * 100,
                (Math.random() - 0.5) * 100,
                (Math.random() - 0.5) * 100
            );
            
            particleVelocities.push(
                (Math.random() - 0.5) * 0.02,
                (Math.random() - 0.5) * 0.02,
                (Math.random() - 0.5) * 0.02
            );
        }

        particles.setAttribute('position', new THREE.Float32BufferAttribute(particleVertices, 3));
        const particleSystem = new THREE.Points(particles, particleMaterial);
        scene.add(particleSystem);

        camera.position.z = 50;

        // Animation loop
        function animate() {
            requestAnimationFrame(animate);

            // Rotate stars slowly
            stars.rotation.x += 0.0005;
            stars.rotation.y += 0.0002;

            // Animate particles
            const positions = particleSystem.geometry.attributes.position.array;
            for (let i = 0; i < particleCount * 3; i += 3) {
                positions[i] += particleVelocities[i / 3 * 3];
                positions[i + 1] += particleVelocities[i / 3 * 3 + 1];
                positions[i + 2] += particleVelocities[i / 3 * 3 + 2];

                // Reset particles that go too far
                if (Math.abs(positions[i]) > 50) particleVelocities[i / 3 * 3] *= -1;
                if (Math.abs(positions[i + 1]) > 50) particleVelocities[i / 3 * 3 + 1] *= -1;
                if (Math.abs(positions[i + 2]) > 50) particleVelocities[i / 3 * 3 + 2] *= -1;
            }
            particleSystem.geometry.attributes.position.needsUpdate = true;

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
