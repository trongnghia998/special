const jwt = require('jsonwebtoken');
const { ChatRoom, Message } = require('../models/Chat');
const { Notification } = require('../models/Friendship');
const User = require('../models/User');

// Store online users
const onlineUsers = new Map();
const userSockets = new Map();

module.exports = (io) => {
    // Authentication middleware for Socket.io
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
            
            if (!token) {
                return next(new Error('Authentication error - No token'));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.userId).select('-password');
            
            if (!user) {
                return next(new Error('Authentication error - User not found'));
            }

            socket.userId = user._id.toString();
            socket.user = user;
            next();
        } catch (error) {
            console.error('Socket auth error:', error);
            next(new Error('Authentication error'));
        }
    });

    io.on('connection', async (socket) => {
        console.log(`🔌 User connected: ${socket.user.firstName} ${socket.user.lastName} (${socket.userId})`);
        
        // Store user connection
        onlineUsers.set(socket.userId, {
            socketId: socket.id,
            user: socket.user,
            lastSeen: new Date()
        });
        userSockets.set(socket.id, socket.userId);

        // Join user to their personal room for notifications
        socket.join(`user_${socket.userId}`);

        // Broadcast online status to friends
        socket.broadcast.emit('user_online', {
            userId: socket.userId,
            user: {
                _id: socket.user._id,
                firstName: socket.user.firstName,
                lastName: socket.user.lastName,
                avatar: socket.user.avatar
            }
        });

        // Send current online users list
        const onlineUsersList = Array.from(onlineUsers.values()).map(user => ({
            userId: user.user._id,
            user: {
                _id: user.user._id,
                firstName: user.user.firstName,
                lastName: user.user.lastName,
                avatar: user.user.avatar
            }
        }));
        socket.emit('online_users', onlineUsersList);

        // Handle joining chat rooms
        socket.on('join_chat', async (chatRoomId) => {
            try {
                const chatRoom = await ChatRoom.findById(chatRoomId);
                if (chatRoom && chatRoom.isParticipant(socket.userId)) {
                    socket.join(chatRoomId);
                    console.log(`User ${socket.userId} joined chat room ${chatRoomId}`);
                    
                    // Mark messages as read
                    await Message.updateMany(
                        { chatRoom: chatRoomId, 'readBy.user': { $ne: socket.userId } },
                        { $push: { readBy: { user: socket.userId } } }
                    );
                }
            } catch (error) {
                console.error('Join chat error:', error);
                socket.emit('error', { message: 'Cannot join chat room' });
            }
        });

        // Handle leaving chat rooms
        socket.on('leave_chat', (chatRoomId) => {
            socket.leave(chatRoomId);
            console.log(`User ${socket.userId} left chat room ${chatRoomId}`);
        });

        // Handle sending messages
        socket.on('send_message', async (data) => {
            try {
                const { chatRoomId, content, messageType = 'text', replyTo } = data;

                // Verify user is participant
                const chatRoom = await ChatRoom.findById(chatRoomId);
                if (!chatRoom || !chatRoom.isParticipant(socket.userId)) {
                    return socket.emit('error', { message: 'Not authorized to send message' });
                }

                // Create message
                const message = new Message({
                    chatRoom: chatRoomId,
                    sender: socket.userId,
                    content,
                    messageType,
                    replyTo: replyTo || null
                });

                await message.save();
                
                // Populate sender info
                await message.populate('sender', 'firstName lastName avatar');
                if (replyTo) {
                    await message.populate('replyTo');
                }

                // Update chat room last activity
                chatRoom.lastMessage = message._id;
                chatRoom.lastActivity = new Date();
                await chatRoom.save();

                // Emit to all participants in the chat room
                io.to(chatRoomId).emit('new_message', {
                    message,
                    chatRoom: chatRoomId
                });

                // Send push notification to offline users
                const offlineParticipants = chatRoom.participants.filter(p => 
                    p.user.toString() !== socket.userId && !onlineUsers.has(p.user.toString())
                );

                for (const participant of offlineParticipants) {
                    await Notification.createNotification({
                        recipient: participant.user,
                        sender: socket.userId,
                        type: 'message',
                        title: `${socket.user.firstName} ${socket.user.lastName}`,
                        message: content.length > 50 ? content.substring(0, 50) + '...' : content,
                        data: { chatRoomId, messageId: message._id }
                    });
                }

            } catch (error) {
                console.error('Send message error:', error);
                socket.emit('error', { message: 'Failed to send message' });
            }
        });

        // Handle message reactions
        socket.on('add_reaction', async (data) => {
            try {
                const { messageId, emoji } = data;
                
                const message = await Message.findById(messageId);
                if (!message) {
                    return socket.emit('error', { message: 'Message not found' });
                }

                await message.addReaction(socket.userId, emoji);
                await message.populate('reactions.user', 'firstName lastName avatar');

                // Emit to all participants
                io.to(message.chatRoom.toString()).emit('message_reaction', {
                    messageId,
                    reactions: message.reactions
                });

            } catch (error) {
                console.error('Add reaction error:', error);
                socket.emit('error', { message: 'Failed to add reaction' });
            }
        });

        // Handle typing indicators
        socket.on('typing_start', (data) => {
            const { chatRoomId } = data;
            socket.to(chatRoomId).emit('user_typing', {
                userId: socket.userId,
                user: socket.user,
                chatRoomId
            });
        });

        socket.on('typing_stop', (data) => {
            const { chatRoomId } = data;
            socket.to(chatRoomId).emit('user_stop_typing', {
                userId: socket.userId,
                chatRoomId
            });
        });

        // Handle post interactions real-time
        socket.on('post_liked', (data) => {
            // Broadcast post like to all connected users
            socket.broadcast.emit('post_update', {
                type: 'like',
                postId: data.postId,
                userId: socket.userId,
                user: socket.user
            });
        });

        socket.on('post_commented', (data) => {
            // Broadcast new comment to all connected users
            socket.broadcast.emit('post_update', {
                type: 'comment',
                postId: data.postId,
                comment: data.comment,
                userId: socket.userId,
                user: socket.user
            });
        });

        // Handle notifications
        socket.on('mark_notification_read', async (notificationId) => {
            try {
                await Notification.markAsRead(notificationId, socket.userId);
                socket.emit('notification_read', { notificationId });
            } catch (error) {
                console.error('Mark notification read error:', error);
            }
        });

        socket.on('mark_all_notifications_read', async () => {
            try {
                await Notification.markAllAsRead(socket.userId);
                socket.emit('all_notifications_read');
            } catch (error) {
                console.error('Mark all notifications read error:', error);
            }
        });

        // Handle disconnect
        socket.on('disconnect', () => {
            console.log(`🔌 User disconnected: ${socket.user.firstName} ${socket.user.lastName}`);
            
            // Remove from online users
            onlineUsers.delete(socket.userId);
            userSockets.delete(socket.id);

            // Broadcast offline status
            socket.broadcast.emit('user_offline', {
                userId: socket.userId,
                lastSeen: new Date()
            });
        });

        // Error handling
        socket.on('error', (error) => {
            console.error('Socket error:', error);
            socket.emit('error', { message: 'Socket error occurred' });
        });
    });

    // Helper function to emit to specific user
    io.emitToUser = (userId, event, data) => {
        const userInfo = onlineUsers.get(userId);
        if (userInfo) {
            io.to(userInfo.socketId).emit(event, data);
        }
    };

    // Helper function to check if user is online
    io.isUserOnline = (userId) => {
        return onlineUsers.has(userId);
    };

    // Helper function to get online users count
    io.getOnlineUsersCount = () => {
        return onlineUsers.size;
    };

    console.log('🔌 Socket.io initialized successfully');
};
