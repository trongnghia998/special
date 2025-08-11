// User Profile Management System
// Dynamic user data instead of hard-coded values

class UserProfile {
    constructor() {
        this.userData = this.loadUserData();
        this.initializeProfile();
    }

    // Load user data from localStorage or use defaults
    loadUserData() {
        const savedData = localStorage.getItem('cosmicUserProfile');
        
        if (savedData) {
            return JSON.parse(savedData);
        }
        
        // Default user data - can be customized
        return {
            fullName: this.detectUserName() || 'Cosmic Explorer',
            username: this.generateUsername() || 'cosmouser',
            email: this.generateEmail() || 'user@cosmic.net',
            avatar: 'https://placehold.co/48x48/4F46E5/FFFFFF?text=' + this.getInitials(),
            bio: 'Khám phá vũ trụ cùng Cosmic',
            joinDate: new Date().toLocaleDateString('vi-VN'),
            isOnline: true,
            preferences: {
                theme: 'dark',
                language: 'vi',
                notifications: true
            }
        };
    }

    // Try to detect user name from system or browser
    detectUserName() {
        try {
            // Try to get from Windows username path
            const pathName = window.location.pathname;
            if (pathName.includes('/Users/')) {
                const username = pathName.split('/Users/')[1]?.split('/')[0];
                if (username && username !== 'Public') {
                    return this.capitalizeWords(username);
                }
            }
            
            // Try to get from browser or other sources
            const navigatorName = navigator.userAgent;
            // Add more detection logic here if needed
            
            return null;
        } catch (error) {
            console.log('Could not auto-detect username');
            return null;
        }
    }

    // Generate username from full name
    generateUsername() {
        const name = this.userData?.fullName || this.detectUserName();
        if (name) {
            return '@' + name.toLowerCase()
                .replace(/[^a-z0-9]/g, '')
                .substring(0, 15);
        }
        return '@cosmouser' + Math.floor(Math.random() * 1000);
    }

    // Generate email from name
    generateEmail() {
        const name = this.userData?.fullName || this.detectUserName();
        if (name) {
            const emailName = name.toLowerCase()
                .replace(/[^a-z0-9]/g, '.')
                .replace(/\.+/g, '.')
                .replace(/^\.|\.$/, '');
            return emailName + '@cosmic.net';
        }
        return 'user' + Math.floor(Math.random() * 1000) + '@cosmic.net';
    }

    // Get initials for avatar
    getInitials() {
        const name = this.userData?.fullName || 'CU';
        return name.split(' ')
            .map(word => word.charAt(0))
            .join('')
            .toUpperCase()
            .substring(0, 2);
    }

    // Capitalize words
    capitalizeWords(str) {
        return str.split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    }

    // Save user data to localStorage
    saveUserData() {
        localStorage.setItem('cosmicUserProfile', JSON.stringify(this.userData));
    }

    // Update user profile
    updateProfile(updates) {
        this.userData = { ...this.userData, ...updates };
        this.saveUserData();
        this.updatePageElements();
        this.dispatchProfileUpdate();
    }

    // Initialize profile on page load
    initializeProfile() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                this.updatePageElements();
            });
        } else {
            this.updatePageElements();
        }
    }

    // Update all user-related elements on the page
    updatePageElements() {
        this.updateUserNames();
        this.updateUserAvatars();
        this.updateUserEmails();
        this.updateUserBios();
    }

    // Update all name elements
    updateUserNames() {
        // Main profile names
        const nameSelectors = [
            '.user-full-name',
            '.profile-name',
            '[data-user-name]'
        ];

        nameSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(element => {
                element.textContent = this.userData.fullName;
            });
        });

        // Username elements
        const usernameSelectors = [
            '.user-username',
            '.profile-username',
            '[data-user-username]'
        ];

        usernameSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(element => {
                element.textContent = this.userData.username;
            });
        });

        // Fallback: update common hardcoded patterns
        this.updateHardcodedNames();
    }

    // Update hardcoded names (fallback method)
    updateHardcodedNames() {
        const textNodes = this.getTextNodes(document.body);
        
        textNodes.forEach(node => {
            const text = node.textContent;
            
            // Replace common hardcoded names
            if (text.includes('Alex Starr')) {
                node.textContent = text.replace(/Alex Starr/g, this.userData.fullName);
            }
            
            if (text.includes('@alexstarr')) {
                node.textContent = text.replace(/@alexstarr/g, this.userData.username);
            }
            
            if (text.includes('alex.starr@cosmic.net')) {
                node.textContent = text.replace(/alex\.starr@cosmic\.net/g, this.userData.email);
            }
        });
    }

    // Get all text nodes recursively
    getTextNodes(node) {
        const textNodes = [];
        
        if (node.nodeType === Node.TEXT_NODE) {
            textNodes.push(node);
        } else {
            for (let i = 0; i < node.childNodes.length; i++) {
                textNodes.push(...this.getTextNodes(node.childNodes[i]));
            }
        }
        
        return textNodes;
    }

    // Update avatar elements
    updateUserAvatars() {
        const avatarSelectors = [
            '.user-avatar',
            '.profile-avatar',
            '[data-user-avatar]'
        ];

        avatarSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(element => {
                if (element.tagName === 'IMG') {
                    element.src = this.userData.avatar;
                    element.alt = `${this.userData.fullName} Avatar`;
                }
            });
        });
    }

    // Update email elements
    updateUserEmails() {
        const emailSelectors = [
            '.user-email',
            '[data-user-email]',
            'input[type="email"]'
        ];

        emailSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(element => {
                if (element.tagName === 'INPUT') {
                    element.value = this.userData.email;
                } else {
                    element.textContent = this.userData.email;
                }
            });
        });
    }

    // Update bio elements
    updateUserBios() {
        const bioSelectors = [
            '.user-bio',
            '[data-user-bio]'
        ];

        bioSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(element => {
                element.textContent = this.userData.bio;
            });
        });
    }

    // Dispatch custom event when profile updates
    dispatchProfileUpdate() {
        const event = new CustomEvent('profileUpdated', {
            detail: this.userData
        });
        window.dispatchEvent(event);
    }

    // Get current user data
    getCurrentUser() {
        return { ...this.userData };
    }

    // Check if user is logged in
    isLoggedIn() {
        return this.userData.fullName !== 'Cosmic Explorer';
    }

    // Logout user
    logout() {
        localStorage.removeItem('cosmicUserProfile');
        this.userData = this.loadUserData();
        this.updatePageElements();
        this.dispatchProfileUpdate();
    }

    // Set custom user data (for login process)
    setUserData(userData) {
        this.userData = {
            ...this.userData,
            ...userData,
            username: userData.username?.startsWith('@') 
                ? userData.username 
                : '@' + (userData.username || userData.fullName?.toLowerCase().replace(/\s+/g, '')),
            avatar: userData.avatar || 'https://placehold.co/48x48/4F46E5/FFFFFF?text=' + this.getInitials()
        };
        this.saveUserData();
        this.updatePageElements();
        this.dispatchProfileUpdate();
    }
}

// Global instance
window.userProfile = new UserProfile();

// Global helper functions
window.updateUserProfile = (updates) => {
    window.userProfile.updateProfile(updates);
};

window.getCurrentUser = () => {
    return window.userProfile.getCurrentUser();
};

window.setUserData = (userData) => {
    window.userProfile.setUserData(userData);
};

// Listen for profile updates
window.addEventListener('profileUpdated', (event) => {
    console.log('Profile updated:', event.detail);
});

// Export for modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UserProfile;
}

console.log('🔧 User Profile System Loaded');
console.log('Current user:', window.userProfile.getCurrentUser());
