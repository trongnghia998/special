// User Database & Authentication System
// Real user data management with database simulation

class UserDatabase {
    constructor() {
        this.users = new Map();
        this.currentUserId = null;
        this.initializeDatabase();
    }

    // Initialize with sample users and try to detect current user
    initializeDatabase() {
        console.log('🔄 Initializing User Database...');
        
        // Sample users database
        const sampleUsers = [
            {
                id: 'user_001',
                fullName: 'Nguyễn Văn Nghĩa',
                username: '@nghianguyen',
                email: 'nghia.nguyen@cosmic.net',
                avatar: 'https://placehold.co/48x48/4F46E5/FFFFFF?text=NVN',
                bio: 'Lập trình viên yêu thích khám phá vũ trụ',
                role: 'developer',
                isActive: true,
                lastLogin: new Date(),
                preferences: {
                    theme: 'dark',
                    language: 'vi',
                    notifications: true
                }
            },
            {
                id: 'user_002', 
                fullName: 'Trần Thị Mai',
                username: '@tranmai',
                email: 'mai.tran@cosmic.net',
                avatar: 'https://placehold.co/48x48/7C3AED/FFFFFF?text=TTM',
                bio: 'Nhà thiên văn học nghiên cứu các hành tinh xa',
                role: 'scientist',
                isActive: true,
                lastLogin: new Date(Date.now() - 3600000)
            },
            {
                id: 'user_003',
                fullName: 'Lê Hoàng Phúc',
                username: '@hoangphuc',
                email: 'phuc.le@cosmic.net', 
                avatar: 'https://placehold.co/48x48/10B981/FFFFFF?text=LHP',
                bio: 'Kỹ sư hàng không vũ trụ và phi hành gia',
                role: 'astronaut',
                isActive: false,
                lastLogin: new Date(Date.now() - 86400000)
            }
        ];

        // Load users into database
        sampleUsers.forEach(user => {
            this.users.set(user.id, user);
        });

        // Try to auto-detect current user
        this.detectCurrentUser();
        
        console.log('✅ User Database initialized with', this.users.size, 'users');
    }

    // Auto-detect current user from various sources
    detectCurrentUser() {
        console.log('🔍 Detecting current user...');
        
        // Method 1: Check localStorage for previous login
        const savedUserId = localStorage.getItem('cosmic_current_user_id');
        if (savedUserId && this.users.has(savedUserId)) {
            this.currentUserId = savedUserId;
            console.log('👤 Found saved user:', this.getCurrentUser().fullName);
            return;
        }

        // Method 2: Try to detect from Windows username in path
        const detectedName = this.detectSystemUsername();
        if (detectedName) {
            // Try to find matching user in database
            const matchingUser = this.findUserBySystemName(detectedName);
            if (matchingUser) {
                this.currentUserId = matchingUser.id;
                this.saveCurrentUserId();
                console.log('🎯 Auto-detected user from system:', matchingUser.fullName);
                return;
            }
            
            // Create new user based on system detection
            const newUser = this.createUserFromSystem(detectedName);
            this.currentUserId = newUser.id;
            this.saveCurrentUserId();
            console.log('✨ Created new user from system:', newUser.fullName);
            return;
        }

        // Method 3: Default to first user if no detection
        const firstUser = Array.from(this.users.values())[0];
        this.currentUserId = firstUser.id;
        this.saveCurrentUserId();
        console.log('⚡ Using default user:', firstUser.fullName);
    }

    // Detect Windows username from various sources
    detectSystemUsername() {
        try {
            // Method 1: From URL path (if running locally)
            const pathname = window.location.pathname;
            if (pathname.includes('/Users/')) {
                const username = pathname.split('/Users/')[1]?.split('/')[0];
                if (username && username !== 'Public' && username !== 'Default') {
                    return username;
                }
            }

            // Method 2: From Windows environment variables (if accessible)
            if (typeof process !== 'undefined' && process.env) {
                return process.env.USERNAME || process.env.USER;
            }

            // Method 3: From browser user agent hints (newer browsers)
            if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
                navigator.userAgentData.getHighEntropyValues(['platform']).then(data => {
                    console.log('Platform data:', data);
                });
            }

            // Method 4: From file system access (if available)
            if (window.showDirectoryPicker) {
                // Could potentially detect from file system API
            }

            return null;
        } catch (error) {
            console.log('Could not detect system username:', error);
            return null;
        }
    }

    // Find user in database by system name
    findUserBySystemName(systemName) {
        const normalizedSystemName = systemName.toLowerCase();
        
        for (const user of this.users.values()) {
            const userNameParts = user.fullName.toLowerCase().split(' ');
            const userUsername = user.username.toLowerCase().replace('@', '');
            
            // Check if system name matches any part of user's name or username
            if (userUsername.includes(normalizedSystemName) ||
                userNameParts.some(part => part.includes(normalizedSystemName)) ||
                normalizedSystemName.includes(userUsername)) {
                return user;
            }
        }
        
        return null;
    }

    // Create new user from system detection
    createUserFromSystem(systemName) {
        const userId = 'user_' + Date.now();
        const capitalizedName = this.capitalizeName(systemName);
        const username = '@' + systemName.toLowerCase().replace(/[^a-z0-9]/g, '');
        
        const newUser = {
            id: userId,
            fullName: capitalizedName,
            username: username,
            email: systemName.toLowerCase().replace(/[^a-z0-9]/g, '.') + '@cosmic.net',
            avatar: `https://placehold.co/48x48/4F46E5/FFFFFF?text=${this.getInitials(capitalizedName)}`,
            bio: `Thành viên mới của cộng đồng Cosmic - Được phát hiện từ hệ thống`,
            role: 'user',
            isActive: true,
            lastLogin: new Date(),
            createdAt: new Date(),
            isAutoCreated: true,
            preferences: {
                theme: 'dark',
                language: 'vi',
                notifications: true
            }
        };

        this.users.set(userId, newUser);
        this.saveToLocalStorage();
        
        return newUser;
    }

    // Helper functions
    capitalizeName(name) {
        return name.split(/[\s._-]+/)
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    }

    getInitials(name) {
        return name.split(' ')
            .map(word => word.charAt(0))
            .join('')
            .toUpperCase()
            .substring(0, 2);
    }

    // Database operations
    getCurrentUser() {
        if (!this.currentUserId || !this.users.has(this.currentUserId)) {
            return null;
        }
        return { ...this.users.get(this.currentUserId) };
    }

    updateCurrentUser(updates) {
        if (!this.currentUserId) return false;
        
        const currentUser = this.users.get(this.currentUserId);
        if (!currentUser) return false;
        
        // Update user data
        const updatedUser = { ...currentUser, ...updates };
        
        // Update avatar if name changed
        if (updates.fullName && updates.fullName !== currentUser.fullName) {
            updatedUser.avatar = `https://placehold.co/48x48/4F46E5/FFFFFF?text=${this.getInitials(updates.fullName)}`;
        }
        
        // Update username if not provided but name changed
        if (updates.fullName && !updates.username) {
            updatedUser.username = '@' + updates.fullName.toLowerCase()
                .replace(/[^a-z0-9\s]/g, '')
                .replace(/\s+/g, '');
        }
        
        this.users.set(this.currentUserId, updatedUser);
        this.saveToLocalStorage();
        
        console.log('✅ User updated:', updatedUser.fullName);
        return true;
    }

    switchUser(userId) {
        if (this.users.has(userId)) {
            this.currentUserId = userId;
            this.saveCurrentUserId();
            console.log('🔄 Switched to user:', this.getCurrentUser().fullName);
            return true;
        }
        return false;
    }

    getAllUsers() {
        return Array.from(this.users.values());
    }

    // Authentication methods
    login(credentials) {
        // Simulate login process
        const { username, email } = credentials;
        
        for (const user of this.users.values()) {
            if (user.username === username || user.email === email) {
                this.currentUserId = user.id;
                user.lastLogin = new Date();
                user.isActive = true;
                this.saveCurrentUserId();
                this.saveToLocalStorage();
                
                console.log('✅ Login successful:', user.fullName);
                return { success: true, user: { ...user } };
            }
        }
        
        return { success: false, message: 'User not found' };
    }

    logout() {
        if (this.currentUserId) {
            const user = this.users.get(this.currentUserId);
            if (user) {
                user.isActive = false;
                this.saveToLocalStorage();
            }
        }
        
        this.currentUserId = null;
        localStorage.removeItem('cosmic_current_user_id');
        console.log('👋 User logged out');
    }

    // Persistence methods
    saveCurrentUserId() {
        if (this.currentUserId) {
            localStorage.setItem('cosmic_current_user_id', this.currentUserId);
        }
    }

    saveToLocalStorage() {
        const usersData = {};
        this.users.forEach((user, id) => {
            usersData[id] = user;
        });
        localStorage.setItem('cosmic_users_database', JSON.stringify(usersData));
    }

    loadFromLocalStorage() {
        const savedData = localStorage.getItem('cosmic_users_database');
        if (savedData) {
            const usersData = JSON.parse(savedData);
            this.users.clear();
            Object.entries(usersData).forEach(([id, user]) => {
                this.users.set(id, user);
            });
        }
    }
}

// Real-time User Profile Manager with Database Integration
class RealUserProfile {
    constructor() {
        this.database = new UserDatabase();
        this.initializeProfile();
    }

    initializeProfile() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                this.updateAllPageElements();
            });
        } else {
            this.updateAllPageElements();
        }
    }

    // Update all user elements on page
    updateAllPageElements() {
        const currentUser = this.database.getCurrentUser();
        if (!currentUser) {
            console.error('❌ No current user found');
            return;
        }

        console.log('🔄 Updating page elements for:', currentUser.fullName);

        // Remove all hard-coded content first
        this.clearHardCodedContent();
        
        // Update with real user data
        this.updateUserNames(currentUser);
        this.updateUserAvatars(currentUser);  
        this.updateUserEmails(currentUser);
        this.updateUserBios(currentUser);
        
        // Dispatch update event
        this.dispatchProfileUpdate(currentUser);
    }

    // Clear hard-coded content
    clearHardCodedContent() {
        // Find and update text nodes containing "Alex Starr"
        this.replaceTextInDocument('Alex Starr', '{{USER_NAME}}');
        this.replaceTextInDocument('@alexstarr', '{{USER_USERNAME}}');
        this.replaceTextInDocument('alex.starr@cosmic.net', '{{USER_EMAIL}}');
    }

    // Replace text in all text nodes
    replaceTextInDocument(searchText, placeholder) {
        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            null,
            false
        );

        const textNodes = [];
        let node;
        while (node = walker.nextNode()) {
            if (node.textContent.includes(searchText)) {
                textNodes.push(node);
            }
        }

        textNodes.forEach(node => {
            node.textContent = node.textContent.replace(new RegExp(searchText, 'g'), placeholder);
        });
    }

    // Update user names with real data
    updateUserNames(user) {
        // Update by selectors
        const nameSelectors = [
            '.user-full-name',
            '[data-user-name]',
            'h1:contains("Alex Starr")',
            'h2:contains("Alex Starr")', 
            'h3:contains("Alex Starr")',
            'h4:contains("Alex Starr")'
        ];

        nameSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector.replace(':contains("Alex Starr")', ''));
            elements.forEach(element => {
                if (element.textContent.includes('Alex Starr') || 
                    element.classList.contains('user-full-name') ||
                    element.hasAttribute('data-user-name')) {
                    element.textContent = user.fullName;
                }
            });
        });

        // Update usernames
        const usernameSelectors = [
            '.user-username',
            '[data-user-username]'
        ];

        usernameSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(element => {
                element.textContent = user.username;
            });
        });

        // Replace placeholders
        this.replacePlaceholders('{{USER_NAME}}', user.fullName);
        this.replacePlaceholders('{{USER_USERNAME}}', user.username);
    }

    // Update avatars
    updateUserAvatars(user) {
        const avatarSelectors = [
            '.user-avatar',
            '[data-user-avatar]',
            'img[alt*="User Avatar"]',
            'img[alt*="Avatar"]'
        ];

        avatarSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(element => {
                if (element.tagName === 'IMG') {
                    element.src = user.avatar;
                    element.alt = `${user.fullName} Avatar`;
                }
            });
        });
    }

    // Update emails
    updateUserEmails(user) {
        const emailSelectors = [
            '.user-email',
            '[data-user-email]',
            'input[type="email"]'
        ];

        emailSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(element => {
                if (element.tagName === 'INPUT') {
                    if (element.value.includes('alex.starr') || element.classList.contains('user-email')) {
                        element.value = user.email;
                    }
                } else {
                    if (element.textContent.includes('alex.starr') || element.classList.contains('user-email')) {
                        element.textContent = user.email;
                    }
                }
            });
        });

        this.replacePlaceholders('{{USER_EMAIL}}', user.email);
    }

    // Update bios
    updateUserBios(user) {
        const bioSelectors = [
            '.user-bio',
            '[data-user-bio]'
        ];

        bioSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(element => {
                element.textContent = user.bio;
            });
        });
    }

    // Replace placeholder text
    replacePlaceholders(placeholder, realValue) {
        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            null,
            false
        );

        const textNodes = [];
        let node;
        while (node = walker.nextNode()) {
            if (node.textContent.includes(placeholder)) {
                textNodes.push(node);
            }
        }

        textNodes.forEach(node => {
            node.textContent = node.textContent.replace(new RegExp(placeholder, 'g'), realValue);
        });
    }

    // Dispatch profile update event
    dispatchProfileUpdate(user) {
        const event = new CustomEvent('realProfileUpdated', {
            detail: user
        });
        window.dispatchEvent(event);
    }

    // Public methods
    getCurrentUser() {
        return this.database.getCurrentUser();
    }

    updateProfile(updates) {
        const success = this.database.updateCurrentUser(updates);
        if (success) {
            this.updateAllPageElements();
        }
        return success;
    }

    switchUser(userId) {
        const success = this.database.switchUser(userId);
        if (success) {
            this.updateAllPageElements();
        }
        return success;
    }

    getAllUsers() {
        return this.database.getAllUsers();
    }

    login(credentials) {
        const result = this.database.login(credentials);
        if (result.success) {
            this.updateAllPageElements();
        }
        return result;
    }

    logout() {
        this.database.logout();
        // Could redirect to login page or show default user
    }
}

// Global instance - Real user system
window.realUserProfile = new RealUserProfile();

// Global helper functions
window.getCurrentRealUser = () => {
    return window.realUserProfile.getCurrentUser();
};

window.updateRealUserProfile = (updates) => {
    return window.realUserProfile.updateProfile(updates);
};

window.switchToUser = (userId) => {
    return window.realUserProfile.switchUser(userId);
};

window.getAllRealUsers = () => {
    return window.realUserProfile.getAllUsers();
};

// Listen for real profile updates
window.addEventListener('realProfileUpdated', (event) => {
    console.log('✅ Real Profile Updated:', event.detail);
});

// Export for modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { UserDatabase, RealUserProfile };
}

console.log('🚀 Real User Database System Loaded');
const currentUser = window.getCurrentRealUser();
if (currentUser) {
    console.log('👤 Current User:', currentUser.fullName, currentUser.username);
} else {
    console.log('❌ No current user detected');
}
