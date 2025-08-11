// --- Page Navigation and User Menu Logic ---
document.addEventListener('DOMContentLoaded', async () => {
    // Initialize API client
    const api = new ApiClient();
    
    // Initialize cosmic background
    initCosmicBackground();
    
    // Initialize user menu
    initUserMenu();
    
    // Load real data
    await loadHomeFeedData();
    await loadSuggestedFriends();
    await loadCurrentUserProfile();

    // --- Popup Logic ---
    const popup = document.getElementById('create-post-popup');
    const openPopupInput = document.getElementById('open-popup-input');
    const closePopupButton = document.getElementById('close-popup-button');
    const postTextarea = document.getElementById('post-textarea');
    const submitPostButton = document.getElementById('submit-post-button');

    const openPopup = () => popup.classList.remove('hidden');
    const closePopup = () => popup.classList.add('hidden');

    openPopupInput.addEventListener('click', openPopup);
    closePopupButton.addEventListener('click', closePopup);
    popup.addEventListener('click', (e) => {
        // Close popup if clicking on the overlay, but not on the content
        if (e.target === popup) {
            closePopup();
        }
    });

    postTextarea.addEventListener('input', () => {
        // Enable or disable the post button based on content
        submitPostButton.disabled = !postTextarea.value.trim();
    });

    // Handle post submission
    if (submitPostButton) {
        submitPostButton.addEventListener('click', handlePostSubmit);
    }
});

// --- Data Loading Functions ---
async function loadHomeFeedData() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/pages/login.html';
            return;
        }
        
        const api = new ApiClient();
        const response = await api.request('/posts/feed');
        
        if (response.success && response.posts) {
            renderPosts(response.posts);
        }
    } catch (error) {
        console.error('Error loading feed:', error);
        // Keep existing demo data if API fails
    }
}

async function loadCurrentUserProfile() {
    console.log('Loading current user profile...');
    try {
        const token = localStorage.getItem('token');
        console.log('Token found:', token ? 'Yes' : 'No');
        
        if (!token) {
            console.log('No token found - user needs to login');
            // Instead of redirecting, we'll just keep the demo data for now
            return;
        }
        
        const api = new ApiClient();
        console.log('Making API request to /auth/me');
        const response = await api.request('/auth/me');
        
        console.log('API response:', response);
        
        if (response.success && response.user) {
            console.log('User data received:', response.user);
            updateCurrentUserProfile(response.user);
        } else {
            console.error('API response was not successful:', response);
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
    }
}

async function loadSuggestedFriends() {
    try {
        const api = new ApiClient();
        const response = await api.request('/users/suggestions');
        
        if (response.success && response.users) {
            renderSuggestedFriends(response.users);
        }
    } catch (error) {
        console.error('Error loading suggested friends:', error);
        // Keep existing demo data if API fails
    }
}

function renderPosts(posts) {
    const postsContainer = document.querySelector('.space-y-6'); // Main posts container
    if (!postsContainer) return;
    
    // Clear existing demo posts
    const existingPosts = postsContainer.querySelectorAll('.bg-gray-900\\/80');
    existingPosts.forEach(post => {
        // Only remove if it contains demo data
        if (post.textContent.includes('Alex Starr') || post.textContent.includes('Cosmo Explorer')) {
            post.remove();
        }
    });
    
    // Add real posts
    posts.forEach(post => {
        const postElement = createPostElement(post);
        postsContainer.appendChild(postElement);
    });
}

function createPostElement(post) {
    const postDiv = document.createElement('div');
    postDiv.className = 'bg-gray-900/80 backdrop-blur-md rounded-2xl p-6 border border-gray-700/50';
    
    const timeAgo = formatTimeAgo(new Date(post.createdAt));
    
    postDiv.innerHTML = `
        <div class="flex items-start space-x-4">
            <img src="${post.author.avatar}" alt="${post.author.firstName}" class="w-12 h-12 rounded-full">
            <div class="flex-1">
                <div class="flex items-center justify-between">
                    <div>
                        <h3 class="font-bold text-lg text-white">${post.author.firstName} ${post.author.lastName}</h3>
                        <p class="text-gray-400 text-sm">@${post.author.username} · ${timeAgo}</p>
                    </div>
                </div>
                <p class="text-gray-300 mt-3 leading-relaxed">${post.content}</p>
                
                ${post.images && post.images.length > 0 ? `
                <div class="mt-4">
                    <img src="${post.images[0]}" alt="Post image" class="w-full rounded-xl max-h-96 object-cover">
                </div>
                ` : ''}
                
                <div class="flex items-center justify-between mt-6 text-gray-400">
                    <button class="flex items-center space-x-2 hover:text-blue-400 transition-colors" onclick="likePost('${post._id}')">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                        </svg>
                        <span>${post.likes?.length || 0}</span>
                    </button>
                    <button class="flex items-center space-x-2 hover:text-green-400 transition-colors">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                        </svg>
                        <span>${post.comments?.length || 0}</span>
                    </button>
                    <button class="flex items-center space-x-2 hover:text-purple-400 transition-colors">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"></path>
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    `;
    
    return postDiv;
}

function updateCurrentUserProfile(user) {
    console.log('Updating profile with user:', user);
    
    // Update all instances of "Alex Starr" text
    const allTextElements = document.querySelectorAll('*');
    allTextElements.forEach(element => {
        // Only update text nodes, not input values or other content
        if (element.childNodes.length === 1 && element.firstChild.nodeType === Node.TEXT_NODE) {
            if (element.textContent.trim() === 'Alex Starr') {
                element.textContent = `${user.firstName} ${user.lastName}`;
                console.log('Updated name element:', element);
            }
        }
        
        // Update @alexstarr usernames
        if (element.textContent.trim() === '@alexstarr') {
            element.textContent = `@${user.username}`;
            console.log('Updated username element:', element);
        }
    });
    
    // Update avatar images - more specific approach
    const avatarImages = document.querySelectorAll('img[alt="User Avatar"], img[src*="placehold.co"]');
    avatarImages.forEach(img => {
        if (user.avatar) {
            img.src = user.avatar;
        }
        img.alt = `${user.firstName} ${user.lastName}`;
        console.log('Updated avatar:', img);
    });
    
    // Update any h3 elements that contain "Alex Starr"
    const nameHeadings = document.querySelectorAll('h3');
    nameHeadings.forEach(heading => {
        if (heading.textContent.includes('Alex Starr')) {
            heading.textContent = `${user.firstName} ${user.lastName}`;
            console.log('Updated heading:', heading);
        }
    });
}

function renderSuggestedFriends(users) {
    const suggestionsContainer = document.querySelector('#right-sidebar .space-y-4');
    if (!suggestionsContainer) return;
    
    // Clear existing demo suggestions
    const existingSuggestions = suggestionsContainer.querySelectorAll('.flex.items-center.justify-between');
    existingSuggestions.forEach(suggestion => {
        if (suggestion.textContent.includes('Cosmo Explorer') || suggestion.textContent.includes('Galaxy Gazer')) {
            suggestion.remove();
        }
    });
    
    // Add real suggestions (limit to 2-3)
    users.slice(0, 3).forEach(user => {
        const suggestionElement = createSuggestionElement(user);
        suggestionsContainer.appendChild(suggestionElement);
    });
}

function createSuggestionElement(user) {
    const suggestionDiv = document.createElement('div');
    suggestionDiv.className = 'flex items-center justify-between p-4 hover:bg-gray-700/30 rounded-lg transition-colors';
    
    suggestionDiv.innerHTML = `
        <div class="flex items-center space-x-3">
            <img src="${user.avatar}" alt="${user.firstName}" class="w-10 h-10 rounded-full">
            <div>
                <p class="font-semibold text-white">${user.firstName} ${user.lastName}</p>
                <p class="text-sm text-gray-400">@${user.username}</p>
            </div>
        </div>
        <button class="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors" onclick="followUser('${user._id}')">
            Theo dõi
        </button>
    `;
    
    return suggestionDiv;
}

function formatTimeAgo(date) {
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) return 'Vừa xong';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} phút trước`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} giờ trước`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} ngày trước`;
    
    return date.toLocaleDateString('vi-VN');
}

// Action functions
async function likePost(postId) {
    try {
        const api = new ApiClient();
        await api.request(`/posts/${postId}/like`, { method: 'POST' });
        // Refresh posts or update like count
        loadHomeFeedData();
    } catch (error) {
        console.error('Error liking post:', error);
    }
}

async function followUser(userId) {
    try {
        const api = new ApiClient();
        await api.request(`/users/${userId}/follow`, { method: 'POST' });
        // Refresh suggestions
        loadSuggestedFriends();
    } catch (error) {
        console.error('Error following user:', error);
    }
}

// --- Logout Function ---
function handleLogout() {
    try {
        // Show confirmation dialog
        if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
            // Clear token from localStorage
            localStorage.removeToken('token');
            
            // Clear any user data
            sessionStorage.clear();
            
            // Show logout message
            console.log('User logged out successfully');
            
            // Redirect to login page (correct path)
            window.location.href = '/pages/login.html';
        }
    } catch (error) {
        console.error('Error during logout:', error);
        // Force redirect even if there's an error
        localStorage.removeItem('token');
        window.location.href = '/pages/login.html';
    }
}

// --- Post Submission Function ---
async function handlePostSubmit() {
    try {
        const postTextarea = document.getElementById('post-textarea');
        const content = postTextarea?.value.trim();
        
        if (!content) {
            alert('Vui lòng nhập nội dung bài viết!');
            return;
        }

        // Disable button while submitting
        const submitButton = document.getElementById('submit-post-button');
        submitButton.disabled = true;
        submitButton.textContent = 'Đang đăng...';

        const api = new ApiClient();
        const response = await api.request('/posts', {
            method: 'POST',
            body: JSON.stringify({ content })
        });

        if (response.success) {
            // Clear textarea
            postTextarea.value = '';
            
            // Close popup
            const popup = document.getElementById('create-post-popup');
            popup.classList.add('hidden');
            
            // Show success message
            alert('Bài viết đã được đăng thành công!');
            
            // Refresh feed to show new post
            await loadHomeFeedData();
        } else {
            throw new Error(response.message || 'Có lỗi xảy ra khi đăng bài viết');
        }
    } catch (error) {
        console.error('Error creating post:', error);
        alert('Có lỗi xảy ra khi đăng bài viết: ' + error.message);
    } finally {
        // Re-enable button
        const submitButton = document.getElementById('submit-post-button');
        submitButton.disabled = false;
        submitButton.textContent = 'Đăng';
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
        window.location.href = '/pages/login.html';
    };
}

// Toggle user menu dropdown (legacy - keeping for compatibility)
function toggleUserMenu() {
    const userMenu = document.getElementById('userMenu');
    if (userMenu) {
        userMenu.classList.toggle('hidden');
    }
}

// Close user menu when clicking outside (legacy - keeping for compatibility)
document.addEventListener('click', function(event) {
    const userMenu = document.getElementById('userMenu');
    const userMenuTrigger = event.target.closest('[onclick="toggleUserMenu()"]');
    
    if (userMenu && !userMenu.contains(event.target) && !userMenuTrigger) {
        userMenu.classList.add('hidden');
    }
});

// Make functions available globally
window.toggleUserMenu = toggleUserMenu;
