// --- Page Navigation and User Menu Logic ---
document.addEventListener('DOMContentLoaded', async () => {
    // Initialize API client
    const api = new ApiClient();
    
    // Initialize cosmic background
    initCosmicBackground();
    
    // Initialize user menu
    initUserMenu();
    
    // Load discovery data
    await loadDiscoveryData();
    await loadTrendingTopics();
    await loadCurrentUserProfile();
});

// --- Data Loading Functions ---
async function loadDiscoveryData() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/pages/login.html';
            return;
        }
        
        const api = new ApiClient();
        const response = await api.request('/posts/trending');
        
        if (response.success && response.posts) {
            renderTrendingPosts(response.posts);
        }
    } catch (error) {
        console.error('Error loading discovery data:', error);
        // Keep existing demo data if API fails
    }
}

async function loadCurrentUserProfile() {
    console.log('Loading current user profile for discovery...');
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
            updateUserDropdownMenu(response.user);
            updateSidebarUserInfo(response.user);
        } else {
            console.error('API response was not successful:', response);
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
    }
}

function updateUserDropdownMenu(user) {
    console.log('Updating user dropdown menu...');
    
    // Update dropdown trigger avatar
    const dropdownAvatar = document.querySelector('.user-menu-trigger img, [onclick="toggleUserMenu()"] img');
    if (dropdownAvatar && user.avatar) {
        dropdownAvatar.src = user.avatar;
        dropdownAvatar.alt = `${user.firstName} ${user.lastName}`;
        console.log('Updated dropdown trigger avatar');
    }
    
    // Update dropdown menu content
    const dropdownMenu = document.getElementById('userMenu');
    if (dropdownMenu) {
        // Update avatar in dropdown
        const menuAvatar = dropdownMenu.querySelector('img');
        if (menuAvatar && user.avatar) {
            menuAvatar.src = user.avatar;
            menuAvatar.alt = `${user.firstName} ${user.lastName}`;
        }
        
        // Update name and username in dropdown
        const nameElement = dropdownMenu.querySelector('.font-semibold, .font-bold');
        if (nameElement) {
            nameElement.textContent = `${user.firstName} ${user.lastName}`;
        }
        
        const usernameElement = dropdownMenu.querySelector('.text-gray-400, .text-sm');
        if (usernameElement && usernameElement.textContent.includes('@')) {
            usernameElement.textContent = `@${user.username}`;
        }
    }
}

function updateSidebarUserInfo(user) {
    console.log('Updating sidebar user info...');
    
    // Update right sidebar user profile section
    const rightSidebar = document.getElementById('right-sidebar');
    if (rightSidebar) {
        // Update any user avatars in sidebar
        const sidebarAvatars = rightSidebar.querySelectorAll('img[alt*="Alex"], img[src*="placehold.co"]');
        sidebarAvatars.forEach(img => {
            if (user.avatar) {
                img.src = user.avatar;
            }
            img.alt = `${user.firstName} ${user.lastName}`;
        });
        
        // Update user names in sidebar
        const sidebarNames = rightSidebar.querySelectorAll('h3, .font-semibold, .font-bold');
        sidebarNames.forEach(element => {
            if (element.textContent.includes('Alex Starr')) {
                element.textContent = element.textContent.replace('Alex Starr', `${user.firstName} ${user.lastName}`);
            }
        });
        
        // Update usernames in sidebar  
        const sidebarUsernames = rightSidebar.querySelectorAll('.text-gray-400, .text-sm');
        sidebarUsernames.forEach(element => {
            if (element.textContent.includes('@alexstarr')) {
                element.textContent = element.textContent.replace('@alexstarr', `@${user.username}`);
            }
        });
    }
}

async function loadTrendingTopics() {
    try {
        const api = new ApiClient();
        const response = await api.request('/posts/trending-topics');
        
        if (response.success && response.topics) {
            renderTrendingTopics(response.topics);
        }
    } catch (error) {
        console.error('Error loading trending topics:', error);
        // Keep existing demo data if API fails
    }
}

function renderTrendingPosts(posts) {
    const postsContainer = document.querySelector('#trending-posts .space-y-6');
    if (!postsContainer) return;
    
    // Clear existing demo posts
    const existingPosts = postsContainer.querySelectorAll('.bg-gray-900\\/80');
    existingPosts.forEach(post => {
        if (post.textContent.includes('demo') || post.textContent.includes('placeholder')) {
            post.remove();
        }
    });
    
    // Add real posts
    posts.forEach(post => {
        const postElement = createTrendingPostElement(post);
        postsContainer.appendChild(postElement);
    });
}

function createTrendingPostElement(post) {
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
                    <span class="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-3 py-1 rounded-full text-xs font-semibold">
                        Trending
                    </span>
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
    console.log('Updating discovery profile with user:', user);
    
    // Validate user data first
    if (!validateUserData(user)) {
        console.error('Invalid user data, skipping profile update');
        return;
    }
    
    const fullName = `${user.firstName} ${user.lastName}`;
    const username = `@${user.username}`;
    
    // Update all instances of default names with real user data
    const allTextElements = document.querySelectorAll('*');
    allTextElements.forEach(element => {
        // Only update text nodes, not input values or other content
        if (element.childNodes.length === 1 && element.firstChild.nodeType === Node.TEXT_NODE) {
            if (element.textContent.trim() === 'Alex Starr') {
                element.textContent = fullName;
                console.log('Updated name element:', element);
            }
        }
        
        // Update @alexstarr usernames
        if (element.textContent.trim() === '@alexstarr') {
            element.textContent = username;
            console.log('Updated username element:', element);
        }
    });
    
    // Update avatar images using enhanced method
    const avatarImages = document.querySelectorAll('img[alt="User Avatar"], img[src*="placehold.co"], img[alt*="Alex"]');
    avatarImages.forEach(img => {
        setAvatarWithFallback(img, user.avatar, fullName);
        console.log('Updated avatar with fallback:', img);
    });
    
    // Update any h3 elements that contain "Alex Starr"
    const nameHeadings = document.querySelectorAll('h3');
    nameHeadings.forEach(heading => {
        if (heading.textContent.includes('Alex Starr')) {
            heading.textContent = heading.textContent.replace('Alex Starr', fullName);
            console.log('Updated heading:', heading);
        }
    });
    
    // Update user dropdown menu specifically
    const userDropdownName = document.querySelector('.user-dropdown .font-semibold, #userMenu .font-semibold');
    if (userDropdownName && (userDropdownName.textContent.includes('Alex Starr') || userDropdownName.textContent.trim() === 'Alex Starr')) {
        userDropdownName.textContent = fullName;
        console.log('Updated dropdown name:', userDropdownName);
    }
    
    const userDropdownUsername = document.querySelector('.user-dropdown .text-gray-400, #userMenu .text-gray-400');
    if (userDropdownUsername && userDropdownUsername.textContent.includes('@alexstarr')) {
        userDropdownUsername.textContent = username;
        console.log('Updated dropdown username:', userDropdownUsername);
    }
    
    // Update sidebar profile section if exists
    const sidebarProfileName = document.querySelector('#right-sidebar h3');
    if (sidebarProfileName && sidebarProfileName.textContent.includes('Alex Starr')) {
        sidebarProfileName.textContent = sidebarProfileName.textContent.replace('Alex Starr', fullName);
        console.log('Updated sidebar profile name:', sidebarProfileName);
    }
    
    // Update any profile links or elements with user data
    const profileLinks = document.querySelectorAll('a[href*="profile"], [data-user]');
    profileLinks.forEach(link => {
        if (link.textContent.includes('Alex Starr')) {
            link.textContent = link.textContent.replace('Alex Starr', fullName);
        }
        if (link.textContent.includes('@alexstarr')) {
            link.textContent = link.textContent.replace('@alexstarr', username);
        }
    });
    
    // Update navigation user trigger
    const navUserTrigger = document.querySelector('[onclick="toggleUserMenu()"]');
    if (navUserTrigger) {
        const triggerImg = navUserTrigger.querySelector('img');
        if (triggerImg) {
            setAvatarWithFallback(triggerImg, user.avatar, fullName);
        }
    }
    
    console.log('Discovery profile update completed for:', user.username);
}

function renderTrendingTopics(topics) {
    const topicsContainer = document.querySelector('#trending-topics .space-y-3');
    if (!topicsContainer) return;
    
    // Clear existing demo topics
    const existingTopics = topicsContainer.querySelectorAll('.flex.items-center.justify-between');
    existingTopics.forEach(topic => {
        if (topic.textContent.includes('#') && topic.textContent.includes('demo')) {
            topic.remove();
        }
    });
    
    // Add real topics
    topics.slice(0, 5).forEach(topic => {
        const topicElement = createTopicElement(topic);
        topicsContainer.appendChild(topicElement);
    });
}

function createTopicElement(topic) {
    const topicDiv = document.createElement('div');
    topicDiv.className = 'flex items-center justify-between p-3 hover:bg-gray-700/30 rounded-lg transition-colors cursor-pointer';
    
    topicDiv.innerHTML = `
        <div>
            <p class="font-semibold text-blue-400">${topic.hashtag}</p>
            <p class="text-sm text-gray-400">${topic.postCount} bài viết</p>
        </div>
        <div class="text-right">
            <p class="text-sm text-gray-400">Trending</p>
        </div>
    `;
    
    topicDiv.addEventListener('click', () => {
        searchHashtag(topic.hashtag);
    });
    
    return topicDiv;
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

// Helper function to handle avatar loading with fallback
function setAvatarWithFallback(imgElement, avatarUrl, userName) {
    if (!imgElement) return;
    
    // Set loading placeholder
    imgElement.style.opacity = '0.5';
    
    if (avatarUrl && avatarUrl !== 'https://placehold.co/100x100/333/white?text=Avatar') {
        imgElement.onload = () => {
            imgElement.style.opacity = '1';
            console.log('Avatar loaded successfully:', avatarUrl);
        };
        
        imgElement.onerror = () => {
            console.warn('Failed to load avatar, using fallback:', avatarUrl);
            imgElement.src = `https://placehold.co/100x100/444/white?text=${encodeURIComponent(userName.charAt(0))}`;
            imgElement.style.opacity = '1';
        };
        
        imgElement.src = avatarUrl;
    } else {
        // Use initial fallback
        imgElement.src = `https://placehold.co/100x100/444/white?text=${encodeURIComponent(userName.charAt(0))}`;
        imgElement.style.opacity = '1';
    }
    
    imgElement.alt = userName;
}

// Enhanced user profile validation
function validateUserData(user) {
    if (!user) {
        console.error('User data is null or undefined');
        return false;
    }
    
    const requiredFields = ['firstName', 'lastName', 'username'];
    const missingFields = requiredFields.filter(field => !user[field]);
    
    if (missingFields.length > 0) {
        console.error('Missing required user fields:', missingFields);
        return false;
    }
    
    console.log('User data validation passed:', {
        name: `${user.firstName} ${user.lastName}`,
        username: user.username,
        hasAvatar: !!user.avatar
    });
    
    return true;
}

// Action functions
async function likePost(postId) {
    try {
        const api = new ApiClient();
        await api.request(`/posts/${postId}/like`, { method: 'POST' });
        loadDiscoveryData();
    } catch (error) {
        console.error('Error liking post:', error);
    }
}

async function searchHashtag(hashtag) {
    try {
        const api = new ApiClient();
        const response = await api.request(`/posts/search?hashtag=${encodeURIComponent(hashtag)}`);
        
        if (response.success && response.posts) {
            renderTrendingPosts(response.posts);
        }
    } catch (error) {
        console.error('Error searching hashtag:', error);
    }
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
