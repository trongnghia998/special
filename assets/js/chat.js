// Chat Manager for Real-time Messaging
class ChatManager {
    constructor() {
        this.currentChatRoom = null;
        this.chatRooms = [];
        this.onlineFriends = [];
        this.typingTimeout = null;
        this.api = null;
        this.socket = null;
    }

    async init(apiClient, socketClient) {
        this.api = apiClient;
        this.socket = socketClient;
        
        this.setupEventListeners();
        this.setupSocketListeners();
        await this.loadChatRooms();
        await this.loadOnlineFriends();
        
        console.log('💬 Chat Manager initialized');
    }

    setupEventListeners() {
        // Message input events
        const messageInput = document.getElementById('message-input');
        const sendButton = document.getElementById('send-button');
        
        if (messageInput && sendButton) {
            messageInput.addEventListener('input', () => {
                this.handleMessageInput();
            });
            
            messageInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });
            
            sendButton.addEventListener('click', () => {
                this.sendMessage();
            });
        }

        // Chat search
        const chatSearch = document.getElementById('chat-search');
        if (chatSearch) {
            chatSearch.addEventListener('input', (e) => {
                this.filterChatRooms(e.target.value);
            });
        }

        // Friend search in modal
        const friendSearch = document.getElementById('friend-search');
        if (friendSearch) {
            friendSearch.addEventListener('input', (e) => {
                this.searchFriends(e.target.value);
            });
        }
    }

    setupSocketListeners() {
        // Connection status
        this.socket.on('connected', () => {
            this.updateConnectionStatus(true);
        });

        this.socket.on('disconnected', () => {
            this.updateConnectionStatus(false);
        });

        // Online users
        this.socket.on('online_users', (users) => {
            this.updateOnlineUsers(users);
        });

        this.socket.on('user_online', (data) => {
            this.handleUserOnline(data);
        });

        this.socket.on('user_offline', (data) => {
            this.handleUserOffline(data);
        });

        // Messages
        this.socket.on('new_message', (data) => {
            this.handleNewMessage(data);
        });

        this.socket.on('message_reaction', (data) => {
            this.handleMessageReaction(data);
        });

        // Typing indicators
        this.socket.on('user_typing', (data) => {
            this.showTypingIndicator(data);
        });

        this.socket.on('user_stop_typing', (data) => {
            this.hideTypingIndicator(data);
        });
    }

    updateConnectionStatus(connected) {
        const indicator = document.getElementById('status-indicator');
        const statusText = document.getElementById('status-text');
        
        if (connected) {
            indicator.className = 'w-2 h-2 rounded-full bg-green-500';
            statusText.textContent = 'Trực tuyến';
        } else {
            indicator.className = 'w-2 h-2 rounded-full bg-red-500';
            statusText.textContent = 'Mất kết nối';
        }
    }

    async loadChatRooms() {
        try {
            const response = await this.api.request('/chat');
            
            if (response.success) {
                this.chatRooms = response.chatRooms;
                this.renderChatRooms();
            }
        } catch (error) {
            console.error('Load chat rooms error:', error);
        }
    }

    renderChatRooms() {
        const container = document.getElementById('chat-rooms-list');
        
        if (this.chatRooms.length === 0) {
            container.innerHTML = `
                <div class="flex flex-col items-center justify-center h-64 text-gray-400">
                    <i class="fas fa-comments text-4xl mb-4"></i>
                    <p class="text-center">Chưa có cuộc trò chuyện nào</p>
                    <p class="text-center text-sm">Bắt đầu chat với bạn bè!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = '';
        
        this.chatRooms.forEach(chatRoom => {
            const chatElement = this.createChatRoomElement(chatRoom);
            container.appendChild(chatElement);
        });
    }

    createChatRoomElement(chatRoom) {
        const div = document.createElement('div');
        div.className = 'flex items-center gap-3 p-3 rounded-lg hover:bg-gray-700/30 cursor-pointer transition-colors';
        div.dataset.chatId = chatRoom._id;

        // Get other participant (for direct chats)
        const currentUserId = this.getCurrentUserId();
        const otherParticipant = chatRoom.participants.find(p => p.user._id !== currentUserId)?.user;
        
        if (!otherParticipant) return div;

        const isOnline = this.isUserOnline(otherParticipant._id);
        const lastMessage = chatRoom.lastMessage;
        const timeAgo = lastMessage ? this.formatTime(lastMessage.createdAt) : '';

        div.innerHTML = `
            <div class="relative">
                <img src="${otherParticipant.avatar || '/assets/images/default-avatar.png'}" 
                     alt="${otherParticipant.firstName}" 
                     class="w-12 h-12 rounded-full object-cover">
                ${isOnline ? '<div class="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-gray-800 rounded-full"></div>' : ''}
            </div>
            <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between">
                    <h3 class="font-semibold text-white truncate">${otherParticipant.firstName} ${otherParticipant.lastName}</h3>
                    <span class="text-xs text-gray-400">${timeAgo}</span>
                </div>
                <p class="text-sm text-gray-400 truncate">
                    ${lastMessage ? lastMessage.content : 'Bắt đầu cuộc trò chuyện'}
                </p>
            </div>
        `;

        div.addEventListener('click', () => {
            this.openChatRoom(chatRoom);
        });

        return div;
    }

    async openChatRoom(chatRoom) {
        this.currentChatRoom = chatRoom;
        
        // Update UI
        this.showChatArea();
        this.updateChatHeader(chatRoom);
        
        // Join socket room
        this.socket.joinChat(chatRoom._id);
        
        // Load messages
        await this.loadMessages(chatRoom._id);
        
        // Mark as read
        await this.markChatAsRead(chatRoom._id);
    }

    showChatArea() {
        document.getElementById('welcome-screen').classList.add('hidden');
        document.getElementById('chat-header').classList.remove('hidden');
        document.getElementById('messages-area').classList.remove('hidden');
    }

    updateChatHeader(chatRoom) {
        const currentUserId = this.getCurrentUserId();
        const otherParticipant = chatRoom.participants.find(p => p.user._id !== currentUserId)?.user;
        
        if (otherParticipant) {
            document.getElementById('chat-user-avatar').src = otherParticipant.avatar || '/assets/images/default-avatar.png';
            document.getElementById('chat-user-name').textContent = `${otherParticipant.firstName} ${otherParticipant.lastName}`;
            
            const isOnline = this.isUserOnline(otherParticipant._id);
            document.getElementById('chat-user-status').textContent = isOnline ? 'Đang hoạt động' : 'Không hoạt động';
        }
    }

    async loadMessages(chatRoomId, page = 1) {
        try {
            const response = await this.api.request(`/chat/${chatRoomId}/messages?page=${page}&limit=50`);
            
            if (response.success) {
                const container = document.getElementById('messages-container');
                
                if (page === 1) {
                    container.innerHTML = '';
                }
                
                response.messages.forEach(message => {
                    const messageElement = this.createMessageElement(message);
                    container.appendChild(messageElement);
                });

                // Scroll to bottom
                container.scrollTop = container.scrollHeight;
            }
        } catch (error) {
            console.error('Load messages error:', error);
        }
    }

    createMessageElement(message) {
        const div = document.createElement('div');
        const currentUserId = this.getCurrentUserId();
        const isOwn = message.sender._id === currentUserId;
        
        div.className = `flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4`;
        div.dataset.messageId = message._id;

        const time = this.formatTime(message.createdAt);

        div.innerHTML = `
            <div class="max-w-xs lg:max-w-md">
                ${!isOwn ? `
                    <div class="flex items-center gap-2 mb-1">
                        <img src="${message.sender.avatar || '/assets/images/default-avatar.png'}" 
                             class="w-6 h-6 rounded-full">
                        <span class="text-sm text-gray-400">${message.sender.firstName}</span>
                    </div>
                ` : ''}
                <div class="flex items-end gap-2 ${isOwn ? 'flex-row-reverse' : ''}">
                    <div class="px-4 py-2 rounded-2xl ${isOwn ? 'bg-blue-600 text-white' : 'bg-gray-700 text-white'}">
                        <p class="text-sm">${this.escapeHtml(message.content)}</p>
                    </div>
                    <span class="text-xs text-gray-400">${time}</span>
                </div>
                ${message.reactions && message.reactions.length > 0 ? `
                    <div class="flex gap-1 mt-1 ${isOwn ? 'justify-end' : ''}">
                        ${message.reactions.map(reaction => `
                            <span class="text-xs bg-gray-600 px-2 py-1 rounded-full">
                                ${reaction.emoji} ${reaction.user.firstName}
                            </span>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `;

        return div;
    }

    handleMessageInput() {
        const input = document.getElementById('message-input');
        const sendButton = document.getElementById('send-button');
        
        if (input.value.trim()) {
            sendButton.disabled = false;
            sendButton.classList.remove('opacity-50');
            
            // Send typing indicator
            if (this.currentChatRoom && !this.typingTimeout) {
                this.socket.startTyping(this.currentChatRoom._id);
            }
            
            // Clear existing timeout
            clearTimeout(this.typingTimeout);
            
            // Set new timeout
            this.typingTimeout = setTimeout(() => {
                if (this.currentChatRoom) {
                    this.socket.stopTyping(this.currentChatRoom._id);
                }
                this.typingTimeout = null;
            }, 1000);
        } else {
            sendButton.disabled = true;
            sendButton.classList.add('opacity-50');
        }
    }

    sendMessage() {
        const input = document.getElementById('message-input');
        const content = input.value.trim();
        
        if (!content || !this.currentChatRoom) return;

        // Send via socket
        this.socket.sendMessage(this.currentChatRoom._id, content);
        
        // Clear input
        input.value = '';
        this.handleMessageInput();
        
        // Stop typing indicator
        if (this.typingTimeout) {
            clearTimeout(this.typingTimeout);
            this.socket.stopTyping(this.currentChatRoom._id);
            this.typingTimeout = null;
        }
    }

    handleNewMessage(data) {
        if (data.chatRoom === this.currentChatRoom?._id) {
            // Add message to current chat
            const container = document.getElementById('messages-container');
            const messageElement = this.createMessageElement(data.message);
            container.appendChild(messageElement);
            container.scrollTop = container.scrollHeight;
            
            // Mark as read
            this.markChatAsRead(data.chatRoom);
        }
        
        // Update chat room in sidebar
        this.updateChatRoomInList(data.chatRoom, data.message);
    }

    updateChatRoomInList(chatRoomId, lastMessage) {
        // Find and update the chat room element
        const chatElement = document.querySelector(`[data-chat-id="${chatRoomId}"]`);
        if (chatElement) {
            const lastMessageElement = chatElement.querySelector('.text-gray-400.truncate');
            if (lastMessageElement) {
                lastMessageElement.textContent = lastMessage.content;
            }
        }
    }

    showTypingIndicator(data) {
        if (data.chatRoomId === this.currentChatRoom?._id) {
            const indicator = document.getElementById('typing-indicator');
            const typingUser = document.getElementById('typing-user');
            
            typingUser.textContent = `${data.user.firstName} đang gõ...`;
            indicator.classList.remove('hidden');
        }
    }

    hideTypingIndicator(data) {
        if (data.chatRoomId === this.currentChatRoom?._id) {
            const indicator = document.getElementById('typing-indicator');
            indicator.classList.add('hidden');
        }
    }

    async markChatAsRead(chatRoomId) {
        try {
            await this.api.request(`/chat/${chatRoomId}/mark-read`, { method: 'POST' });
        } catch (error) {
            console.error('Mark read error:', error);
        }
    }

    // Friend-related methods
    updateOnlineUsers(users) {
        this.onlineFriends = users;
        this.renderOnlineFriends();
    }

    handleUserOnline(data) {
        const existingUser = this.onlineFriends.find(u => u.userId === data.userId);
        if (!existingUser) {
            this.onlineFriends.push(data);
            this.renderOnlineFriends();
        }
    }

    handleUserOffline(data) {
        this.onlineFriends = this.onlineFriends.filter(u => u.userId !== data.userId);
        this.renderOnlineFriends();
    }

    renderOnlineFriends() {
        const container = document.getElementById('online-friends');
        
        if (this.onlineFriends.length === 0) {
            container.innerHTML = '<div class="text-center text-gray-400 text-sm">Không có bạn bè online</div>';
            return;
        }

        container.innerHTML = '';
        
        this.onlineFriends.forEach(friendData => {
            const div = document.createElement('div');
            div.className = 'flex-shrink-0 text-center cursor-pointer';
            div.innerHTML = `
                <div class="relative mb-1">
                    <img src="${friendData.user.avatar || '/assets/images/default-avatar.png'}" 
                         class="w-12 h-12 rounded-full object-cover">
                    <div class="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-gray-800 rounded-full"></div>
                </div>
                <span class="text-xs text-gray-300">${friendData.user.firstName}</span>
            `;
            
            div.addEventListener('click', async () => {
                await this.startDirectChat(friendData.user._id);
            });
            
            container.appendChild(div);
        });
    }

    async startDirectChat(recipientId) {
        try {
            const response = await this.api.request('/chat/direct', {
                method: 'POST',
                body: JSON.stringify({ recipientId })
            });
            
            if (response.success) {
                await this.openChatRoom(response.chatRoom);
                this.closeNewChatModal();
            }
        } catch (error) {
            console.error('Start direct chat error:', error);
        }
    }

    // Modal methods
    showNewChatModal() {
        document.getElementById('new-chat-modal').classList.remove('hidden');
    }

    closeNewChatModal() {
        document.getElementById('new-chat-modal').classList.add('hidden');
        document.getElementById('friend-search').value = '';
        document.getElementById('friend-search-results').innerHTML = '';
    }

    async searchFriends(query) {
        if (!query.trim()) {
            document.getElementById('friend-search-results').innerHTML = '';
            return;
        }

        try {
            const response = await this.api.request(`/friends/search?q=${encodeURIComponent(query)}`);
            
            if (response.success) {
                this.renderFriendSearchResults(response.users);
            }
        } catch (error) {
            console.error('Search friends error:', error);
        }
    }

    renderFriendSearchResults(users) {
        const container = document.getElementById('friend-search-results');
        
        if (users.length === 0) {
            container.innerHTML = '<div class="text-center text-gray-400 py-4">Không tìm thấy bạn bè</div>';
            return;
        }

        container.innerHTML = '';
        
        users.forEach(user => {
            const div = document.createElement('div');
            div.className = 'flex items-center gap-3 p-3 rounded-lg hover:bg-gray-700/30 cursor-pointer';
            
            div.innerHTML = `
                <img src="${user.avatar || '/assets/images/default-avatar.png'}" 
                     class="w-10 h-10 rounded-full object-cover">
                <div class="flex-1">
                    <h4 class="font-medium text-white">${user.firstName} ${user.lastName}</h4>
                    <p class="text-sm text-gray-400">${user.email}</p>
                </div>
            `;
            
            div.addEventListener('click', async () => {
                await this.startDirectChat(user._id);
            });
            
            container.appendChild(div);
        });
    }

    // Utility methods
    isUserOnline(userId) {
        return this.onlineFriends.some(friend => friend.userId === userId);
    }

    getCurrentUserId() {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        return user.id || user._id;
    }

    formatTime(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        
        if (diff < 60000) return 'Vừa xong';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}p`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
        
        return date.toLocaleDateString('vi-VN');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    filterChatRooms(query) {
        // Implement chat room filtering
        // This would filter the displayed chat rooms based on search query
    }
}

// Global instance
window.chatManager = new ChatManager();

// Global modal functions
function showNewChatModal() {
    chatManager.showNewChatModal();
}

function closeNewChatModal() {
    chatManager.closeNewChatModal();
}
