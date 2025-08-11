// Friend Management System
class FriendManager {
    constructor() {
        this.init();
        this.friends = [];
        this.friendRequests = [];
        this.suggestedFriends = [];
        this.onlineUsers = [];
        this.searchResults = [];
        this.currentFilter = 'all';
    }

    async init() {
        // Initialize Socket.io connection
        if (typeof io !== 'undefined') {
            this.socket = io();
            this.setupSocketListeners();
        }

        // Initialize components
        this.initializeEventListeners();
        await this.loadUserData();
        await this.loadFriends();
        await this.loadFriendRequests();
        await this.loadSuggestedFriends();
    }

    initializeEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('user-search');
        if (searchInput) {
            let searchTimeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.searchUsers(e.target.value.trim());
                }, 300);
            });
        }

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Update active filter button
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active', 'bg-purple-600'));
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.add('bg-gray-700'));
                
                e.target.classList.add('active', 'bg-purple-600');
                e.target.classList.remove('bg-gray-700');
                
                this.currentFilter = e.target.dataset.filter;
                this.applySearchFilter();
            });
        });

        // Notifications toggle
        const notificationsBtn = document.getElementById('notifications-btn');
        const notificationsDropdown = document.getElementById('notifications-dropdown');
        
        if (notificationsBtn && notificationsDropdown) {
            notificationsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                notificationsDropdown.classList.toggle('hidden');
            });

            document.addEventListener('click', () => {
                notificationsDropdown.classList.add('hidden');
            });
        }
    }

    setupSocketListeners() {
        // User online/offline status
        this.socket.on('user:online', (user) => {
            this.updateUserOnlineStatus(user, true);
        });

        this.socket.on('user:offline', (user) => {
            this.updateUserOnlineStatus(user, false);
        });

        // Friend request notifications
        this.socket.on('friend:request', (request) => {
            this.addFriendRequest(request);
            this.showNotification('Lời mời kết bạn mới', `${request.from.displayName} đã gửi lời mời kết bạn`, 'friend-request');
        });

        this.socket.on('friend:accept', (friendship) => {
            this.addFriend(friendship);
            this.showNotification('Chấp nhận kết bạn', `${friendship.friend.displayName} đã chấp nhận lời mời kết bạn`, 'friend-accept');
        });

        this.socket.on('friend:decline', (request) => {
            this.removeFriendRequest(request._id);
        });

        // Online users list
        this.socket.on('users:online', (users) => {
            this.onlineUsers = users;
            this.renderOnlineUsers();
        });
    }

    async loadUserData() {
        try {
            const user = await api.get('/users/me');
            document.getElementById('nav-username').textContent = user.displayName;
            document.getElementById('nav-user-avatar').src = user.avatar || '/assets/images/default-avatar.png';
        } catch (error) {
            console.error('Error loading user data:', error);
            this.handleAuthError();
        }
    }

    async loadFriends() {
        try {
            const response = await api.get('/friends');
            this.friends = response.friends || [];
            this.renderFriends();
        } catch (error) {
            console.error('Error loading friends:', error);
        }
    }

    async loadFriendRequests() {
        try {
            const response = await api.get('/friends/requests');
            this.friendRequests = response.requests || [];
            this.renderFriendRequests();
        } catch (error) {
            console.error('Error loading friend requests:', error);
        }
    }

    async loadSuggestedFriends() {
        try {
            const response = await api.get('/friends/suggestions');
            this.suggestedFriends = response.suggestions || [];
            this.renderSuggestedFriends();
        } catch (error) {
            console.error('Error loading suggested friends:', error);
        }
    }

    async searchUsers(query) {
        if (!query || query.length < 2) {
            this.searchResults = [];
            this.renderSearchResults();
            return;
        }

        try {
            const response = await api.get('/users/search', { q: query });
            this.searchResults = response.users || [];
            this.applySearchFilter();
        } catch (error) {
            console.error('Error searching users:', error);
            this.searchResults = [];
            this.renderSearchResults();
        }
    }

    applySearchFilter() {
        let filteredResults = [...this.searchResults];

        switch (this.currentFilter) {
            case 'online':
                filteredResults = filteredResults.filter(user => 
                    this.onlineUsers.some(onlineUser => onlineUser._id === user._id)
                );
                break;
            case 'mutual':
                // Filter users with mutual friends
                filteredResults = filteredResults.filter(user => 
                    user.mutualFriends && user.mutualFriends.length > 0
                );
                break;
            default:
                // 'all' - no additional filtering
                break;
        }

        this.renderSearchResults(filteredResults);
    }

    renderSearchResults(results = this.searchResults) {
        const container = document.getElementById('search-results');
        if (!container) return;

        if (results.length === 0) {
            container.innerHTML = `
                <div class="text-center py-12 text-gray-400">
                    <i class="fas fa-search text-6xl mb-4"></i>
                    <h3 class="text-xl font-semibold mb-2">Không tìm thấy kết quả</h3>
                    <p>Thử tìm kiếm với từ khóa khác</p>
                </div>
            `;
            return;
        }

        container.innerHTML = results.map(user => this.createUserCard(user)).join('');
    }

    renderFriends() {
        const container = document.getElementById('friends-list');
        const countElement = document.getElementById('friends-count');
        
        if (countElement) {
            countElement.textContent = this.friends.length;
        }

        if (!container) return;

        if (this.friends.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 text-gray-400">
                    <i class="fas fa-user-friends text-3xl mb-2"></i>
                    <p class="text-sm">Chưa có bạn bè nào</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.friends.map(friendship => 
            this.createFriendCard(friendship.friend)
        ).join('');
    }

    renderFriendRequests() {
        const container = document.getElementById('friend-requests');
        const countElement = document.getElementById('friend-requests-count');
        
        if (countElement) {
            countElement.textContent = this.friendRequests.length;
        }

        if (!container) return;

        if (this.friendRequests.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 text-gray-400">
                    <i class="fas fa-inbox text-3xl mb-2"></i>
                    <p class="text-sm">Không có lời mời nào</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.friendRequests.map(request => 
            this.createFriendRequestCard(request)
        ).join('');
    }

    renderSuggestedFriends() {
        const container = document.getElementById('suggested-friends');
        if (!container) return;

        if (this.suggestedFriends.length === 0) {
            container.innerHTML = `
                <div class="col-span-2 text-center py-8 text-gray-400">
                    <i class="fas fa-users text-4xl mb-2"></i>
                    <p>Không có gợi ý nào</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.suggestedFriends.map(user => 
            this.createSuggestedFriendCard(user)
        ).join('');
    }

    renderOnlineUsers() {
        const container = document.getElementById('online-users');
        if (!container) return;

        if (this.onlineUsers.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 text-gray-400">
                    <i class="fas fa-wifi text-3xl mb-2"></i>
                    <p class="text-sm">Không ai online</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.onlineUsers.map(user => 
            this.createOnlineUserCard(user)
        ).join('');
    }

    createUserCard(user) {
        const isOnline = this.onlineUsers.some(onlineUser => onlineUser._id === user._id);
        const isFriend = this.friends.some(friendship => friendship.friend._id === user._id);
        const hasPendingRequest = this.friendRequests.some(request => 
            request.from._id === user._id || request.to._id === user._id
        );

        let actionButton = '';
        if (isFriend) {
            actionButton = `
                <button class="px-3 py-1 bg-green-600 text-white text-sm rounded-lg cursor-not-allowed" disabled>
                    <i class="fas fa-check mr-1"></i>Bạn bè
                </button>
            `;
        } else if (hasPendingRequest) {
            actionButton = `
                <button class="px-3 py-1 bg-yellow-600 text-white text-sm rounded-lg cursor-not-allowed" disabled>
                    <i class="fas fa-clock mr-1"></i>Đã gửi
                </button>
            `;
        } else {
            actionButton = `
                <button onclick="friendManager.sendFriendRequest('${user._id}')" 
                        class="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition-colors">
                    <i class="fas fa-user-plus mr-1"></i>Kết bạn
                </button>
            `;
        }

        return `
            <div class="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700/70 transition-colors">
                <div class="flex items-center gap-3">
                    <div class="relative">
                        <img src="${user.avatar || '/assets/images/default-avatar.png'}" 
                             alt="${user.displayName}" class="w-12 h-12 rounded-full">
                        ${isOnline ? '<div class="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-gray-800"></div>' : ''}
                    </div>
                    <div>
                        <h4 class="font-semibold text-white">${user.displayName}</h4>
                        <p class="text-sm text-gray-400">${user.email}</p>
                        ${user.mutualFriends ? `<p class="text-xs text-purple-400">${user.mutualFriends.length} bạn chung</p>` : ''}
                    </div>
                </div>
                <div class="flex gap-2">
                    <button onclick="window.location.href='/pages/friend-profile.html?id=${user._id}'" 
                            class="px-3 py-1 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded-lg transition-colors">
                        <i class="fas fa-eye mr-1"></i>Xem
                    </button>
                    ${actionButton}
                </div>
            </div>
        `;
    }

    createFriendCard(friend) {
        const isOnline = this.onlineUsers.some(user => user._id === friend._id);
        
        return `
            <div class="flex items-center gap-3 p-3 bg-gray-700/30 rounded-lg hover:bg-gray-700/50 transition-colors">
                <div class="relative">
                    <img src="${friend.avatar || '/assets/images/default-avatar.png'}" 
                         alt="${friend.displayName}" class="w-10 h-10 rounded-full">
                    ${isOnline ? '<div class="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-800"></div>' : ''}
                </div>
                <div class="flex-1 min-w-0">
                    <h5 class="font-medium text-white truncate">${friend.displayName}</h5>
                    <p class="text-xs text-gray-400 truncate">${isOnline ? 'Đang hoạt động' : 'Không hoạt động'}</p>
                </div>
                <button onclick="window.location.href='/pages/messages-new.html?userId=${friend._id}'" 
                        class="p-1 text-purple-400 hover:text-purple-300 transition-colors">
                    <i class="fas fa-comment text-sm"></i>
                </button>
            </div>
        `;
    }

    createFriendRequestCard(request) {
        return `
            <div class="p-3 bg-gray-700/30 rounded-lg">
                <div class="flex items-center gap-3 mb-3">
                    <img src="${request.from.avatar || '/assets/images/default-avatar.png'}" 
                         alt="${request.from.displayName}" class="w-10 h-10 rounded-full">
                    <div class="flex-1 min-w-0">
                        <h5 class="font-medium text-white truncate">${request.from.displayName}</h5>
                        <p class="text-xs text-gray-400">${this.formatDate(request.createdAt)}</p>
                    </div>
                </div>
                <div class="flex gap-2">
                    <button onclick="friendManager.acceptFriendRequest('${request._id}')" 
                            class="flex-1 px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors">
                        <i class="fas fa-check mr-1"></i>Chấp nhận
                    </button>
                    <button onclick="friendManager.declineFriendRequest('${request._id}')" 
                            class="flex-1 px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors">
                        <i class="fas fa-times mr-1"></i>Từ chối
                    </button>
                </div>
            </div>
        `;
    }

    createSuggestedFriendCard(user) {
        return `
            <div class="p-4 bg-gray-700/30 rounded-lg text-center">
                <img src="${user.avatar || '/assets/images/default-avatar.png'}" 
                     alt="${user.displayName}" class="w-16 h-16 rounded-full mx-auto mb-3">
                <h5 class="font-medium text-white mb-1">${user.displayName}</h5>
                <p class="text-xs text-gray-400 mb-3">${user.mutualFriends || 0} bạn chung</p>
                <button onclick="friendManager.sendFriendRequest('${user._id}')" 
                        class="w-full px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition-colors">
                    <i class="fas fa-user-plus mr-1"></i>Kết bạn
                </button>
            </div>
        `;
    }

    createOnlineUserCard(user) {
        return `
            <div class="flex items-center gap-3 p-2 bg-gray-700/30 rounded-lg">
                <div class="relative">
                    <img src="${user.avatar || '/assets/images/default-avatar.png'}" 
                         alt="${user.displayName}" class="w-8 h-8 rounded-full">
                    <div class="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-800"></div>
                </div>
                <div class="flex-1 min-w-0">
                    <h6 class="text-sm font-medium text-white truncate">${user.displayName}</h6>
                </div>
            </div>
        `;
    }

    async sendFriendRequest(userId) {
        try {
            await api.post('/friends/request', { userId });
            this.showNotification('Thành công', 'Đã gửi lời mời kết bạn', 'success');
            
            // Refresh search results to update button state
            const searchInput = document.getElementById('user-search');
            if (searchInput && searchInput.value.trim()) {
                this.searchUsers(searchInput.value.trim());
            }
        } catch (error) {
            console.error('Error sending friend request:', error);
            this.showNotification('Lỗi', error.message || 'Không thể gửi lời mời kết bạn', 'error');
        }
    }

    async acceptFriendRequest(requestId) {
        try {
            await api.post(`/friends/accept/${requestId}`);
            this.showNotification('Thành công', 'Đã chấp nhận lời mời kết bạn', 'success');
            await this.loadFriends();
            await this.loadFriendRequests();
        } catch (error) {
            console.error('Error accepting friend request:', error);
            this.showNotification('Lỗi', 'Không thể chấp nhận lời mời kết bạn', 'error');
        }
    }

    async declineFriendRequest(requestId) {
        try {
            await api.delete(`/friends/decline/${requestId}`);
            this.showNotification('Thành công', 'Đã từ chối lời mời kết bạn', 'success');
            await this.loadFriendRequests();
        } catch (error) {
            console.error('Error declining friend request:', error);
            this.showNotification('Lỗi', 'Không thể từ chối lời mời kết bạn', 'error');
        }
    }

    updateUserOnlineStatus(user, isOnline) {
        if (isOnline && !this.onlineUsers.some(u => u._id === user._id)) {
            this.onlineUsers.push(user);
        } else if (!isOnline) {
            this.onlineUsers = this.onlineUsers.filter(u => u._id !== user._id);
        }
        
        this.renderOnlineUsers();
        this.renderFriends(); // Update online indicators in friends list
        this.applySearchFilter(); // Update search results
    }

    addFriendRequest(request) {
        this.friendRequests.unshift(request);
        this.renderFriendRequests();
    }

    removeFriendRequest(requestId) {
        this.friendRequests = this.friendRequests.filter(req => req._id !== requestId);
        this.renderFriendRequests();
    }

    addFriend(friendship) {
        this.friends.push(friendship);
        this.renderFriends();
    }

    showNotification(title, message, type = 'info') {
        // Update notification count
        const countElement = document.getElementById('notification-count');
        if (countElement) {
            const currentCount = parseInt(countElement.textContent) || 0;
            countElement.textContent = currentCount + 1;
            countElement.classList.remove('hidden');
        }

        // Add to notifications list
        const notificationsList = document.getElementById('notifications-list');
        if (notificationsList) {
            const notification = document.createElement('div');
            notification.className = 'px-4 py-3 border-b border-gray-700/50 hover:bg-gray-700/30 transition-colors';
            notification.innerHTML = `
                <div class="flex items-start gap-3">
                    <div class="p-2 rounded-full ${this.getNotificationIconStyle(type)}">
                        <i class="fas ${this.getNotificationIcon(type)} text-sm"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h5 class="font-medium text-white mb-1">${title}</h5>
                        <p class="text-sm text-gray-400">${message}</p>
                        <p class="text-xs text-gray-500 mt-1">${this.formatDate(new Date())}</p>
                    </div>
                </div>
            `;
            
            // Remove empty state if exists
            const emptyState = notificationsList.querySelector('.text-center');
            if (emptyState) {
                emptyState.remove();
            }
            
            notificationsList.insertBefore(notification, notificationsList.firstChild);
        }

        // Show toast notification
        this.showToast(title, message, type);
    }

    getNotificationIcon(type) {
        switch (type) {
            case 'success': return 'fa-check';
            case 'error': return 'fa-times';
            case 'friend-request': return 'fa-user-plus';
            case 'friend-accept': return 'fa-heart';
            default: return 'fa-bell';
        }
    }

    getNotificationIconStyle(type) {
        switch (type) {
            case 'success': return 'bg-green-600';
            case 'error': return 'bg-red-600';
            case 'friend-request': return 'bg-orange-600';
            case 'friend-accept': return 'bg-red-600';
            default: return 'bg-blue-600';
        }
    }

    showToast(title, message, type) {
        const toast = document.createElement('div');
        toast.className = `fixed top-4 right-4 z-50 p-4 rounded-lg text-white transform translate-x-full transition-transform duration-300 ${this.getToastStyle(type)}`;
        toast.innerHTML = `
            <div class="flex items-center gap-3">
                <i class="fas ${this.getNotificationIcon(type)}"></i>
                <div>
                    <h5 class="font-medium">${title}</h5>
                    <p class="text-sm opacity-90">${message}</p>
                </div>
                <button onclick="this.parentElement.parentElement.remove()" class="ml-2 text-white hover:text-gray-200">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        document.body.appendChild(toast);

        // Animate in
        setTimeout(() => {
            toast.classList.remove('translate-x-full');
        }, 100);

        // Auto remove after 5 seconds
        setTimeout(() => {
            toast.classList.add('translate-x-full');
            setTimeout(() => toast.remove(), 300);
        }, 5000);
    }

    getToastStyle(type) {
        switch (type) {
            case 'success': return 'bg-green-600';
            case 'error': return 'bg-red-600';
            case 'friend-request': return 'bg-orange-600';
            case 'friend-accept': return 'bg-red-600';
            default: return 'bg-blue-600';
        }
    }

    formatDate(date) {
        const now = new Date();
        const time = new Date(date);
        const diffMs = now - time;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Vừa xong';
        if (diffMins < 60) return `${diffMins} phút trước`;
        if (diffHours < 24) return `${diffHours} giờ trước`;
        if (diffDays < 7) return `${diffDays} ngày trước`;
        
        return time.toLocaleDateString('vi-VN');
    }

    handleAuthError() {
        localStorage.removeItem('token');
        window.location.href = '/pages/login.html';
    }
}

// User menu toggle
function toggleUserMenu() {
    const menu = document.getElementById('user-menu');
    menu.classList.toggle('hidden');
}

// Logout function
function logout() {
    localStorage.removeItem('token');
    window.location.href = '/pages/login.html';
}

// Initialize when DOM is loaded
let friendManager;
document.addEventListener('DOMContentLoaded', () => {
    friendManager = new FriendManager();
});
