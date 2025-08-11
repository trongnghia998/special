// Global variables
let api;

document.addEventListener('DOMContentLoaded', () => {
    // Initialize API client
    api = new ApiClient();
    
    // Check if user is already logged in
    if (localStorage.getItem('token')) {
        window.location.href = 'home.html';
        return;
    }

    // --- 3D BACKGROUND LOGIC ---
    const init3DScene = () => {
        const canvas = document.getElementById('bg-canvas');
        if (!canvas) return;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        camera.position.z = 10;

        const starGeometry = new THREE.SphereGeometry(1.5, 64, 64);
        const starMaterial = new THREE.MeshBasicMaterial({ color: 0xADD8E6, transparent: true, opacity: 0.9 });
        const star = new THREE.Mesh(starGeometry, starMaterial);
        
        const coronaGeometry = new THREE.SphereGeometry(1.7, 64, 64);
        const coronaMaterial = new THREE.MeshBasicMaterial({ color: 0x00BFFF, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending });
        const corona = new THREE.Mesh(coronaGeometry, coronaMaterial);
        
        const starGroup = new THREE.Group();
        starGroup.add(star);
        starGroup.add(corona);
        scene.add(starGroup);

        const starfieldGeometry = new THREE.BufferGeometry();
        const starfieldCount = 8000;
        const starfieldPos = new Float32Array(starfieldCount * 3);
        for(let i = 0; i < starfieldCount * 3; i++) {
            starfieldPos[i] = (Math.random() - 0.5) * 100;
        }
        starfieldGeometry.setAttribute('position', new THREE.BufferAttribute(starfieldPos, 3));
        const starfieldMaterial = new THREE.PointsMaterial({ size: 0.05, color: 0xFFFFFF, transparent: true, opacity: 0.8 });
        const starfield = new THREE.Points(starfieldGeometry, starfieldMaterial);
        scene.add(starfield);

        const nebulaGeometry = new THREE.BufferGeometry();
        const nebulaCount = 200;
        const nebulaPos = new Float32Array(nebulaCount * 3);
        const nebulaColors = new Float32Array(nebulaCount * 3);
        const nebulaColor = new THREE.Color();
        for(let i = 0; i < nebulaCount; i++) {
            const i3 = i * 3;
            nebulaPos[i3] = (Math.random() - 0.5) * 50;
            nebulaPos[i3 + 1] = (Math.random() - 0.5) * 30;
            nebulaPos[i3 + 2] = (Math.random() - 0.5) * 30 - 20;
            nebulaColor.set(Math.random() > 0.5 ? 0x8A2BE2 : 0x00BFFF);
            nebulaColor.toArray(nebulaColors, i3);
        }
        nebulaGeometry.setAttribute('position', new THREE.BufferAttribute(nebulaPos, 3));
        nebulaGeometry.setAttribute('color', new THREE.BufferAttribute(nebulaColors, 3));
        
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
            size: 15, map: createNebulaTexture(), transparent: true,
            blending: THREE.AdditiveBlending, opacity: 0.2,
            vertexColors: true, depthWrite: false,
        });
        const nebula = new THREE.Points(nebulaGeometry, nebulaMaterial);
        scene.add(nebula);

        let mouseX = 0, mouseY = 0;
        document.addEventListener('mousemove', (event) => {
            mouseX = (event.clientX - window.innerWidth / 2) / 100;
            mouseY = (event.clientY - window.innerHeight / 2) / 100;
        });

        const clock = new THREE.Clock();
        const animate = () => {
            requestAnimationFrame(animate);
            const elapsedTime = clock.getElapsedTime();
            starGroup.rotation.y = elapsedTime * 0.1;
            starGroup.rotation.x = elapsedTime * 0.05;
            nebula.rotation.y = elapsedTime * 0.02;
            camera.position.x += (mouseX - camera.position.x) * 0.02;
            camera.position.y += (-mouseY - camera.position.y) * 0.02;
            camera.lookAt(scene.position);
            renderer.render(scene, camera);
        };
        animate();

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    };

    // --- CUSTOM SELECT LOGIC ---
    const initCustomSelects = () => {
        const currentYear = new Date().getFullYear();
        const optionsData = {
            day: Array.from({ length: 31 }, (_, i) => ({ value: i + 1, label: i + 1 })),
            month: Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `Tháng ${i + 1}` })),
            year: Array.from({ length: 100 }, (_, i) => ({ value: currentYear - i, label: currentYear - i })),
            gender: [
                { value: 'male', label: 'Nam' },
                { value: 'female', label: 'Nữ' },
                { value: 'other', label: 'Khác' }
            ]
        };

        document.querySelectorAll('.custom-select').forEach(selectWrapper => {
            const trigger = selectWrapper.querySelector('.custom-select-trigger');
            const panel = selectWrapper.querySelector('.custom-select-panel');
            const displaySpan = trigger.querySelector('span');
            const type = panel.getAttribute('data-type');
            
            optionsData[type].forEach(optionData => {
                const optionEl = document.createElement('div');
                optionEl.className = 'custom-select-option';
                optionEl.textContent = optionData.label;
                optionEl.setAttribute('data-value', optionData.value);
                panel.appendChild(optionEl);
            });

            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                document.querySelectorAll('.custom-select-panel.open').forEach(openPanel => {
                    if(openPanel !== panel) openPanel.classList.remove('open');
                });
                panel.classList.toggle('open');
            });
            
            panel.addEventListener('click', (e) => {
                if (e.target.classList.contains('custom-select-option')) {
                    displaySpan.textContent = e.target.textContent;
                    displaySpan.classList.remove('text-gray-400');
                    displaySpan.classList.add('text-white');
                    panel.classList.remove('open');
                }
            });
        });

        window.addEventListener('click', () => {
            document.querySelectorAll('.custom-select-panel.open').forEach(panel => {
                panel.classList.remove('open');
            });
        });
    };

    // --- FORM HANDLING ---
    const initFormHandling = () => {
        const form = document.getElementById('registerForm');
        if (!form) return;

        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const submitBtn = document.getElementById('submitBtn');
            const originalText = submitBtn.textContent;
            
            // Get form data
            const formData = {
                firstName: document.getElementById('firstName')?.value.trim(),
                lastName: document.getElementById('lastName')?.value.trim(),
                email: document.getElementById('email')?.value.trim(),
                password: document.getElementById('password')?.value,
                confirmPassword: document.getElementById('confirmPassword')?.value,
                dateOfBirth: getSelectedDate(),
                gender: getSelectedGender(),
                bio: document.getElementById('bio')?.value.trim() || ''
            };
            
            console.log('Raw form data:', formData); // Debug log
            
            // Clean up empty values to avoid validation issues
            const cleanedFormData = { ...formData };
            Object.keys(cleanedFormData).forEach(key => {
                if (cleanedFormData[key] === '' || cleanedFormData[key] === null) {
                    delete cleanedFormData[key];
                }
            });
            
            console.log('Cleaned form data:', cleanedFormData); // Debug log
            
            // Validate form
            if (!validateForm(formData)) {
                return;
            }
            
            console.log('Form data being sent:', cleanedFormData); // Debug log
            
            try {
                // Show loading state
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Đang đăng ký...';
                submitBtn.disabled = true;
                
                // Call API
                const result = await api.register(cleanedFormData);
                
                // Show success message
                showNotification('Đăng ký thành công! Đang chuyển hướng...', 'success');
                
                // Save token and redirect
                if (result.token) {
                    localStorage.setItem('token', result.token);
                    localStorage.setItem('user', JSON.stringify(result.user));
                    
                    setTimeout(() => {
                        window.location.href = 'home.html';
                    }, 2000);
                }
                
            } catch (error) {
                console.error('Register error:', error);
                
                let errorMessage = 'Có lỗi xảy ra khi đăng ký';
                
                if (error.message) {
                    if (error.message.includes('Email đã được sử dụng')) {
                        errorMessage = 'Email này đã được đăng ký';
                    } else if (error.message.includes('Username đã được sử dụng')) {
                        errorMessage = 'Tên người dùng này đã được sử dụng';
                    } else {
                        errorMessage = error.message;
                    }
                }
                
                showNotification(errorMessage, 'error');
                
            } finally {
                // Reset button state
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        });

        // Password visibility toggle
        const setupPasswordToggle = (passwordFieldId, toggleButtonId) => {
            const passwordField = document.getElementById(passwordFieldId);
            const toggleButton = document.getElementById(toggleButtonId);
            
            if (passwordField && toggleButton) {
                toggleButton.addEventListener('click', function() {
                    const type = passwordField.getAttribute('type') === 'password' ? 'text' : 'password';
                    passwordField.setAttribute('type', type);
                    this.innerHTML = type === 'password' ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
                });
            }
        };

        setupPasswordToggle('password', 'togglePassword');
        setupPasswordToggle('confirmPassword', 'toggleConfirmPassword');
    };

    // Helper function to get selected date
    const getSelectedDate = () => {
        const daySelect = document.querySelector('[data-type="day"] .custom-select-trigger span');
        const monthSelect = document.querySelector('[data-type="month"] .custom-select-trigger span');
        const yearSelect = document.querySelector('[data-type="year"] .custom-select-trigger span');
        
        const day = daySelect?.textContent;
        const month = monthSelect?.textContent?.replace('Tháng ', '');
        const year = yearSelect?.textContent;
        
        if (day && month && year && 
            !daySelect.classList.contains('text-gray-400') &&
            !monthSelect.classList.contains('text-gray-400') &&
            !yearSelect.classList.contains('text-gray-400')) {
            return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
        }
        return '';
    };

    // Helper function to get selected gender
    const getSelectedGender = () => {
        const genderSelect = document.querySelector('[data-type="gender"] .custom-select-trigger span');
        const genderText = genderSelect?.textContent;
        
        if (genderText && !genderSelect.classList.contains('text-gray-400')) {
            const genderMap = { 'Nam': 'male', 'Nữ': 'female', 'Khác': 'other' };
            return genderMap[genderText] || '';
        }
        return '';
    };

    // Form validation
    const validateForm = (data) => {
        // Check required fields
        if (!data.firstName || !data.lastName || !data.email || !data.password || !data.confirmPassword) {
            showNotification('Vui lòng điền đầy đủ thông tin bắt buộc', 'error');
            return false;
        }
        
        // Check names
        if (data.firstName.length < 2) {
            showNotification('Tên phải có ít nhất 2 ký tự', 'error');
            return false;
        }
        
        if (data.lastName.length < 2) {
            showNotification('Họ phải có ít nhất 2 ký tự', 'error');
            return false;
        }
        
        // Check email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(data.email)) {
            showNotification('Email không hợp lệ', 'error');
            return false;
        }
        
        // Check password
        if (data.password.length < 6) {
            showNotification('Mật khẩu phải có ít nhất 6 ký tự', 'error');
            return false;
        }
        
        if (data.password !== data.confirmPassword) {
            showNotification('Mật khẩu xác nhận không khớp', 'error');
            return false;
        }
        
        // Check age if date is provided
        if (data.dateOfBirth) {
            const birthDate = new Date(data.dateOfBirth);
            const today = new Date();
            const age = today.getFullYear() - birthDate.getFullYear();
            
            if (age < 13) {
                showNotification('Bạn phải từ 13 tuổi trở lên để đăng ký', 'error');
                return false;
            }
            
            if (age > 120) {
                showNotification('Ngày sinh không hợp lệ', 'error');
                return false;
            }
        }
        
        return true;
    };

    // Notification system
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
    initCustomSelects();
    initFormHandling();
});

// Font Awesome is now loaded from local CSS file