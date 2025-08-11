// Discovery Page Controller
class DiscoveryController {
    constructor() {
        this.init();
        this.backgroundScene = null;
    }

    async init() {
        // Check authentication
        if (!this.checkAuth()) {
            return;
        }

        // Initialize Three.js background
        this.initThreeBackground();
        
        // Initialize page
        this.setupEventListeners();
        
        // Start friend manager when ready
        if (typeof FriendManager !== 'undefined') {
            // Friend manager will be initialized automatically
        } else {
            console.error('FriendManager not loaded');
        }
    }

    checkAuth() {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/pages/login.html';
            return false;
        }
        return true;
    }

    setupEventListeners() {
        // Close dropdowns when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('#notifications-btn')) {
                const dropdown = document.getElementById('notifications-dropdown');
                if (dropdown) {
                    dropdown.classList.add('hidden');
                }
            }

            if (!e.target.closest('[onclick="toggleUserMenu()"]')) {
                const menu = document.getElementById('user-menu');
                if (menu) {
                    menu.classList.add('hidden');
                }
            }
        });

        // Handle responsive navigation
        this.setupResponsiveNav();
    }

    setupResponsiveNav() {
        // Add mobile menu toggle if needed
        const nav = document.querySelector('nav');
        if (window.innerWidth < 768) {
            // Mobile navigation enhancements could go here
        }

        // Handle window resize
        window.addEventListener('resize', () => {
            if (this.backgroundScene) {
                this.backgroundScene.camera.aspect = window.innerWidth / window.innerHeight;
                this.backgroundScene.camera.updateProjectionMatrix();
                this.backgroundScene.renderer.setSize(window.innerWidth, window.innerHeight);
            }
        });
    }

    initThreeBackground() {
        const canvas = document.getElementById('bg-canvas');
        if (!canvas || typeof THREE === 'undefined') return;

        // Scene setup
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true });

        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(window.devicePixelRatio);

        // Create galaxy background
        this.createGalaxyBackground(scene);

        // Create floating particles
        this.createFloatingParticles(scene);

        // Position camera
        camera.position.z = 5;

        // Animation loop
        const animate = () => {
            requestAnimationFrame(animate);

            // Rotate galaxy
            if (scene.children.length > 0) {
                scene.children.forEach((child, index) => {
                    if (child.geometry && child.geometry.type === 'BufferGeometry') {
                        child.rotation.z += 0.001 * (index + 1);
                        child.rotation.y += 0.0005 * (index + 1);
                    }
                });
            }

            renderer.render(scene, camera);
        };

        animate();

        // Store scene for cleanup
        this.backgroundScene = { scene, camera, renderer };
    }

    createGalaxyBackground(scene) {
        const galaxyGeometry = new THREE.BufferGeometry();
        const galaxyCount = 15000;

        const positions = new Float32Array(galaxyCount * 3);
        const colors = new Float32Array(galaxyCount * 3);

        const colorInside = new THREE.Color('#ff6b6b');
        const colorOutside = new THREE.Color('#4ecdc4');

        for (let i = 0; i < galaxyCount; i++) {
            const i3 = i * 3;

            // Galaxy spiral pattern
            const radius = Math.random() * 4;
            const spinAngle = radius * 3;
            const branchAngle = (i % 3) * ((Math.PI * 2) / 3);

            const randomX = Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * 0.3;
            const randomY = Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * 0.3;
            const randomZ = Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * 0.3;

            positions[i3] = Math.cos(branchAngle + spinAngle) * radius + randomX;
            positions[i3 + 1] = randomY;
            positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + randomZ;

            // Colors
            const mixedColor = colorInside.clone();
            mixedColor.lerp(colorOutside, radius / 4);

            colors[i3] = mixedColor.r;
            colors[i3 + 1] = mixedColor.g;
            colors[i3 + 2] = mixedColor.b;
        }

        galaxyGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        galaxyGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        // Material
        const galaxyMaterial = new THREE.PointsMaterial({
            size: 0.01,
            sizeAttenuation: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            vertexColors: true
        });

        // Points
        const galaxy = new THREE.Points(galaxyGeometry, galaxyMaterial);
        scene.add(galaxy);
    }

    createFloatingParticles(scene) {
        const particlesGeometry = new THREE.BufferGeometry();
        const particlesCount = 1000;

        const positions = new Float32Array(particlesCount * 3);

        for (let i = 0; i < particlesCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 20;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
        }

        particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const particlesMaterial = new THREE.PointsMaterial({
            color: '#ffffff',
            size: 0.002,
            transparent: true,
            opacity: 0.8
        });

        const particles = new THREE.Points(particlesGeometry, particlesMaterial);
        scene.add(particles);
    }

    cleanup() {
        // Cleanup Three.js resources
        if (this.backgroundScene) {
            this.backgroundScene.scene.clear();
            this.backgroundScene.renderer.dispose();
        }
    }
}

// User menu toggle function
function toggleUserMenu() {
    const menu = document.getElementById('user-menu');
    if (menu) {
        menu.classList.toggle('hidden');
    }
}

// Logout function
function logout() {
    localStorage.removeItem('token');
    window.location.href = '/pages/login.html';
}

// Initialize when DOM is loaded
let discoveryController;
document.addEventListener('DOMContentLoaded', () => {
    discoveryController = new DiscoveryController();
});

// Cleanup when page unloads
window.addEventListener('beforeunload', () => {
    if (discoveryController) {
        discoveryController.cleanup();
    }
});
