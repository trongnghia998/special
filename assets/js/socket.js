// Socket.io Client for Real-time Communication
class SocketClient {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.eventHandlers = new Map();
        
        // Auto-connect if user is authenticated
        this.init();
    }

    async init() {
        const token = localStorage.getItem('token');
        if (token) {
            await this.connect(token);
        }
    }

    async connect(token) {
        if (this.socket && this.isConnected) {
            return;
        }

        try {
            // Load Socket.io client library
            if (typeof io === 'undefined') {
                await this.loadSocketIOScript();
            }

            this.socket = io('http://localhost:3000', {
                auth: {
                    token: token
                },
                transports: ['websocket', 'polling']
            });

            this.setupEventHandlers();
            console.log('🔌 Attempting to connect to Socket.io server...');

        } catch (error) {
            console.error('Socket connection error:', error);
            this.scheduleReconnect();
        }
    }

    loadSocketIOScript() {
        return new Promise((resolve, reject) => {
            if (typeof io !== 'undefined') {
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.src = 'https://cdn.socket.io/4.7.2/socket.io.min.js';
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Failed to load Socket.io script'));
            document.head.appendChild(script);
        });
    }

    setupEventHandlers() {
        if (!this.socket) return;

        // Connection events
        this.socket.on('connect', () => {
            console.log('🔌 Connected to Socket.io server');
            this.isConnected = true;
            this.reconnectAttempts = 0;
            this.emit('connected');
        });

        this.socket.on('disconnect', (reason) => {
            console.log('🔌 Disconnected from Socket.io server:', reason);
            this.isConnected = false;
            this.emit('disconnected', { reason });
            
            if (reason === 'io server disconnect') {
                // Server disconnected us, don't auto-reconnect
                return;
            }
            
            this.scheduleReconnect();
        });

        this.socket.on('connect_error', (error) => {
            console.error('🔌 Connection error:', error);
            this.isConnected = false;
            this.emit('connection_error', { error });
            this.scheduleReconnect();
        });

        // User status events
        this.socket.on('user_online', (data) => {
            console.log('👤 User online:', data.user.firstName);
            this.emit('user_online', data);
        });

        this.socket.on('user_offline', (data) => {
            console.log('👤 User offline:', data.userId);
            this.emit('user_offline', data);
        });

        this.socket.on('online_users', (users) => {
            console.log('👥 Online users:', users.length);
            this.emit('online_users', users);
        });

        // Message events
        this.socket.on('new_message', (data) => {
            console.log('💬 New message received');
            this.emit('new_message', data);
        });

        this.socket.on('message_reaction', (data) => {
            this.emit('message_reaction', data);
        });

        // Typing events
        this.socket.on('user_typing', (data) => {
            this.emit('user_typing', data);
        });

        this.socket.on('user_stop_typing', (data) => {
            this.emit('user_stop_typing', data);
        });

        // Post events
        this.socket.on('post_update', (data) => {
            this.emit('post_update', data);
        });

        // Notification events
        this.socket.on('notification_read', (data) => {
            this.emit('notification_read', data);
        });

        this.socket.on('all_notifications_read', () => {
            this.emit('all_notifications_read');
        });

        // Error handling
        this.socket.on('error', (error) => {
            console.error('🔌 Socket error:', error);
            this.emit('error', error);
        });
    }

    scheduleReconnect() {
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.error('🔌 Max reconnection attempts reached');
            this.emit('max_reconnect_attempts');
            return;
        }

        const delay = Math.pow(2, this.reconnectAttempts) * 1000; // Exponential backoff
        this.reconnectAttempts++;

        console.log(`🔌 Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);
        
        setTimeout(() => {
            const token = localStorage.getItem('token');
            if (token) {
                this.connect(token);
            }
        }, delay);
    }

    // Event system
    on(event, handler) {
        if (!this.eventHandlers.has(event)) {
            this.eventHandlers.set(event, []);
        }
        this.eventHandlers.get(event).push(handler);
    }

    off(event, handler) {
        if (this.eventHandlers.has(event)) {
            const handlers = this.eventHandlers.get(event);
            const index = handlers.indexOf(handler);
            if (index > -1) {
                handlers.splice(index, 1);
            }
        }
    }

    emit(event, data) {
        if (this.eventHandlers.has(event)) {
            this.eventHandlers.get(event).forEach(handler => {
                try {
                    handler(data);
                } catch (error) {
                    console.error(`Error in event handler for ${event}:`, error);
                }
            });
        }
    }

    // Socket.io methods
    send(event, data) {
        if (this.socket && this.isConnected) {
            this.socket.emit(event, data);
        } else {
            console.warn('Socket not connected, cannot send:', event);
        }
    }

    // Chat methods
    joinChat(chatRoomId) {
        this.send('join_chat', chatRoomId);
    }

    leaveChat(chatRoomId) {
        this.send('leave_chat', chatRoomId);
    }

    sendMessage(chatRoomId, content, messageType = 'text', replyTo = null) {
        this.send('send_message', {
            chatRoomId,
            content,
            messageType,
            replyTo
        });
    }

    addReaction(messageId, emoji) {
        this.send('add_reaction', { messageId, emoji });
    }

    startTyping(chatRoomId) {
        this.send('typing_start', { chatRoomId });
    }

    stopTyping(chatRoomId) {
        this.send('typing_stop', { chatRoomId });
    }

    // Post methods
    notifyPostLiked(postId) {
        this.send('post_liked', { postId });
    }

    notifyPostCommented(postId, comment) {
        this.send('post_commented', { postId, comment });
    }

    // Notification methods
    markNotificationRead(notificationId) {
        this.send('mark_notification_read', notificationId);
    }

    markAllNotificationsRead() {
        this.send('mark_all_notifications_read');
    }

    // Utility methods
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
            this.isConnected = false;
        }
    }

    isOnline() {
        return this.isConnected;
    }

    reconnect() {
        const token = localStorage.getItem('token');
        if (token) {
            this.disconnect();
            this.reconnectAttempts = 0;
            this.connect(token);
        }
    }
}

// Global instance
window.socketClient = new SocketClient();

// Auto-reconnect when user logs in
document.addEventListener('user_logged_in', (event) => {
    const { token } = event.detail;
    window.socketClient.connect(token);
});

// Disconnect when user logs out
document.addEventListener('user_logged_out', () => {
    window.socketClient.disconnect();
});

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SocketClient;
}
