/**
 * This script initializes and animates a 3D cosmic background scene using Three.js.
 * It creates a central glowing star, a starfield, and a nebula effect.
 * The scene responds to mouse movement and window resizing.
 * Also handles login functionality with backend API integration.
 */

// Global variables
let api;

document.addEventListener('DOMContentLoaded', () => {
    
    // Initialize API client
    api = new ApiClient();
    
    // Check if user is already logged in
    if (localStorage.getItem('token')) {
        window.location.href = '/pages/home.html';
        return;
    }
    
    /**
     * Initializes the entire 3D scene, camera, renderer, and objects.
     */
    const init3DScene = () => {
        const canvas = document.getElementById('bg-canvas');
        if (!canvas) {
            console.error("Background canvas element not found.");
            return;
        }

        // --- Core Three.js Components ---
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ 
            canvas: canvas, 
            antialias: true, 
            alpha: true // Allows for transparent background
        });
        renderer.setSize(window.innerWidth, window.innerHeight);
        camera.position.z = 10;

        // --- Central Star and Corona Effect ---
        const starGroup = new THREE.Group();
        
        // The main star
        const starGeometry = new THREE.SphereGeometry(1.5, 64, 64);
        const starMaterial = new THREE.MeshBasicMaterial({ color: 0xADD8E6, transparent: true, opacity: 0.9 });
        const star = new THREE.Mesh(starGeometry, starMaterial);
        starGroup.add(star);
        
        // The outer glow (corona)
        const coronaGeometry = new THREE.SphereGeometry(1.7, 64, 64);
        const coronaMaterial = new THREE.MeshBasicMaterial({ 
            color: 0x00BFFF, 
            transparent: true, 
            opacity: 0.3, 
            blending: THREE.AdditiveBlending // Creates a nice glow effect
        });
        const corona = new THREE.Mesh(coronaGeometry, coronaMaterial);
        starGroup.add(corona);

        scene.add(starGroup);

        // --- Starfield (Distant Stars) ---
        const starfieldGeometry = new THREE.BufferGeometry();
        const starfieldCount = 8000;
        const starfieldPos = new Float32Array(starfieldCount * 3);
        for(let i = 0; i < starfieldCount * 3; i++) {
            starfieldPos[i] = (Math.random() - 0.5) * 100; // Spread stars across a large cube
        }
        starfieldGeometry.setAttribute('position', new THREE.BufferAttribute(starfieldPos, 3));
        const starfieldMaterial = new THREE.PointsMaterial({ 
            size: 0.05, 
            color: 0xFFFFFF, 
            transparent: true, 
            opacity: 0.8 
        });
        const starfield = new THREE.Points(starfieldGeometry, starfieldMaterial);
        scene.add(starfield);

        // --- Nebula Cloud Effect ---
        const nebulaGeometry = new THREE.BufferGeometry();
        const nebulaCount = 200;
        const nebulaPos = new Float32Array(nebulaCount * 3);
        const nebulaColors = new Float32Array(nebulaCount * 3);
        const nebulaColor = new THREE.Color();
        for(let i = 0; i < nebulaCount; i++) {
            const i3 = i * 3;
            // Position nebula particles
            nebulaPos[i3] = (Math.random() - 0.5) * 50;
            nebulaPos[i3 + 1] = (Math.random() - 0.5) * 30;
            nebulaPos[i3 + 2] = (Math.random() - 0.5) * 30 - 20; // Position them further back
            // Assign one of two colors to each particle
            nebulaColor.set(Math.random() > 0.5 ? 0x8A2BE2 : 0x00BFFF); // Blue-violet or Deep Sky Blue
            nebulaColor.toArray(nebulaColors, i3);
        }
        nebulaGeometry.setAttribute('position', new THREE.BufferAttribute(nebulaPos, 3));
        nebulaGeometry.setAttribute('color', new THREE.BufferAttribute(nebulaColors, 3));
        
        /**
         * Creates a canvas-based texture for the nebula particles.
         * @returns {THREE.CanvasTexture} A texture with a radial gradient.
         */
        const createNebulaTexture = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 128; canvas.height = 128;
            const context = canvas.getContext('2d');
            const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
            gradient.addColorStop(0, 'rgba(255,255,255,1)');
            gradient.addColorStop(0.2, 'rgba(255,255,255,0.7)');
            gradient.addColorStop(0.5, 'rgba(255,255,255,0.2)');
            gradient.addColorStop(1, 'rgba(255,255,255,0)');
            context.fillStyle = gradient;
            context.fillRect(0, 0, 128, 128);
            return new THREE.CanvasTexture(canvas);
        }

        const nebulaMaterial = new THREE.PointsMaterial({
            size: 15,
            map: createNebulaTexture(),
            transparent: true,
            blending: THREE.AdditiveBlending,
            opacity: 0.2,
            vertexColors: true, // Use the colors defined in the geometry
            depthWrite: false, // Prevents particles from blocking each other
        });
        const nebula = new THREE.Points(nebulaGeometry, nebulaMaterial);
        scene.add(nebula);

        // --- Mouse Interaction ---
        let mouseX = 0, mouseY = 0;
        document.addEventListener('mousemove', (event) => {
            // Normalize mouse position for subtle camera movement
            mouseX = (event.clientX - window.innerWidth / 2) / 100;
            mouseY = (event.clientY - window.innerHeight / 2) / 100;
        });

        // --- Animation Loop ---
        const clock = new THREE.Clock();
        const animate = () => {
            requestAnimationFrame(animate);
            const elapsedTime = clock.getElapsedTime();
            
            // Rotate objects for a dynamic feel
            starGroup.rotation.y = elapsedTime * 0.1;
            starGroup.rotation.x = elapsedTime * 0.05;
            nebula.rotation.y = elapsedTime * 0.02;
            
            // Parallax effect with mouse
            camera.position.x += (mouseX - camera.position.x) * 0.02;
            camera.position.y += (-mouseY - camera.position.y) * 0.02;
            camera.lookAt(scene.position);
            
            renderer.render(scene, camera);
        };
        animate();

        // --- Window Resize Handler ---
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    };
    
    // --- LOGIN FORM HANDLING ---
    const initLoginForm = () => {
        const loginForm = document.getElementById('login-form');
        const emailInput = loginForm?.querySelector('input[type="email"]');
        const passwordInput = loginForm?.querySelector('input[type="password"]');
        const submitButton = loginForm?.querySelector('.form-button');
        const rememberMeCheckbox = loginForm?.querySelector('input[type="checkbox"]');

        if (!loginForm || !emailInput || !passwordInput || !submitButton) {
            console.error('Login form elements not found');
            return;
        }

        // Handle form submission
        const handleLogin = async (e) => {
            e.preventDefault();
            
            const email = emailInput.value.trim();
            const password = passwordInput.value;
            
            // Basic validation
            if (!email || !password) {
                showNotification('Vui lòng điền đầy đủ thông tin', 'error');
                return;
            }
            
            if (!isValidEmail(email)) {
                showNotification('Email không hợp lệ', 'error');
                return;
            }
            
            // Disable submit button and show loading
            submitButton.disabled = true;
            const originalText = submitButton.textContent;
            submitButton.textContent = 'Đang đăng nhập...';
            
            try {
                const response = await api.login({
                    email: email,
                    password: password
                });
                
                // Store token and user info
                localStorage.setItem('token', response.token);
                localStorage.setItem('user', JSON.stringify(response.user));
                
                // Store remember me preference
                if (rememberMeCheckbox?.checked) {
                    localStorage.setItem('rememberMe', 'true');
                    localStorage.setItem('rememberedEmail', email);
                }
                
                showNotification('Đăng nhập thành công!', 'success');
                
                // Redirect to home page after short delay
                setTimeout(() => {
                    window.location.href = '/pages/home.html';
                }, 1000);
                
            } catch (error) {
                console.error('Login error:', error);
                showNotification(error.message || 'Có lỗi xảy ra, vui lòng thử lại', 'error');
            } finally {
                // Re-enable submit button
                submitButton.disabled = false;
                submitButton.textContent = originalText;
            }
        };

        // Add event listeners
        loginForm.addEventListener('submit', handleLogin);
        
        // Enter key handling
        [emailInput, passwordInput].forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    handleLogin(e);
                }
            });
        });

        // Auto-fill remembered email
        const rememberedEmail = localStorage.getItem('rememberedEmail');
        const rememberMe = localStorage.getItem('rememberMe');
        if (rememberMe === 'true' && rememberedEmail) {
            emailInput.value = rememberedEmail;
            if (rememberMeCheckbox) {
                rememberMeCheckbox.checked = true;
            }
        }

        // Save email when remember me is checked
        const saveRememberedEmail = () => {
            if (rememberMeCheckbox?.checked) {
                localStorage.setItem('rememberedEmail', emailInput.value);
            } else {
                localStorage.removeItem('rememberedEmail');
                localStorage.removeItem('rememberMe');
            }
        };

        emailInput.addEventListener('blur', saveRememberedEmail);
        rememberMeCheckbox?.addEventListener('change', saveRememberedEmail);
    };

    // --- SOCIAL LOGIN HANDLING ---
    const initSocialLogin = () => {
        const googleButton = document.querySelector('.google-button');
        const facebookButton = document.querySelector('.facebook-button');

        if (googleButton) {
            googleButton.addEventListener('click', () => {
                showNotification('Tính năng đăng nhập Google sẽ có sớm!', 'info');
            });
        }

        if (facebookButton) {
            facebookButton.addEventListener('click', () => {
                showNotification('Tính năng đăng nhập Facebook sẽ có sớm!', 'info');
            });
        }
    };

    // --- UTILITY FUNCTIONS ---
    const isValidEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    // Show notification function
    const showNotification = (message, type = 'info') => {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(n => n.remove());

        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        
        const colors = {
            success: 'linear-gradient(135deg, #10B981, #059669)',
            error: 'linear-gradient(135deg, #EF4444, #DC2626)',
            info: 'linear-gradient(135deg, #3B82F6, #2563EB)',
            warning: 'linear-gradient(135deg, #F59E0B, #D97706)'
        };

        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle',
            warning: 'fas fa-exclamation-circle'
        };

        notification.innerHTML = `
            <div class="notification-content" style="display: flex; align-items: center; gap: 10px;">
                <i class="${icons[type] || icons.info}"></i>
                <span>${message}</span>
            </div>
        `;

        // Style the notification
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${colors[type] || colors.info};
            color: white;
            padding: 16px 20px;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            z-index: 10000;
            transform: translateX(100%);
            transition: all 0.3s ease;
            max-width: 400px;
            backdrop-filter: blur(10px);
            font-family: 'Inter', sans-serif;
            font-size: 14px;
            font-weight: 500;
        `;

        // Add to DOM
        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Auto remove after 5 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 5000);

        // Click to close
        notification.addEventListener('click', () => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        });
    };
    
    // --- INITIALIZATION ---
    init3DScene();
    initLoginForm();
    initSocialLogin();
});

// Font Awesome is now loaded from local CSS file
