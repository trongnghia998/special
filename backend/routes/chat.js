const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { ChatRoom, Message } = require('../models/Chat');
const User = require('../models/User');

// Get all chat rooms for current user
router.get('/', auth, async (req, res) => {
    try {
        const chatRooms = await ChatRoom.find({
            'participants.user': req.user._id,
            isActive: true
        })
        .populate('participants.user', 'firstName lastName avatar email')
        .populate('lastMessage')
        .sort({ lastActivity: -1 })
        .limit(50);

        res.json({
            success: true,
            chatRooms
        });
    } catch (error) {
        console.error('Get chat rooms error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể tải danh sách chat'
        });
    }
});

// Create or get direct message chat room
router.post('/direct', auth, async (req, res) => {
    try {
        const { recipientId } = req.body;
        
        if (!recipientId) {
            return res.status(400).json({
                success: false,
                error: 'recipientId is required'
            });
        }

        if (recipientId === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                error: 'Cannot create chat with yourself'
            });
        }

        // Check if recipient exists
        const recipient = await User.findById(recipientId);
        if (!recipient) {
            return res.status(404).json({
                success: false,
                error: 'Người dùng không tồn tại'
            });
        }

        // Check if chat room already exists
        let chatRoom = await ChatRoom.findOne({
            type: 'direct',
            'participants.user': { $all: [req.user._id, recipientId] },
            $expr: { $eq: [{ $size: '$participants' }, 2] }
        }).populate('participants.user', 'firstName lastName avatar email')
        .populate('lastMessage');

        if (!chatRoom) {
            // Create new chat room
            chatRoom = new ChatRoom({
                type: 'direct',
                participants: [
                    { user: req.user._id },
                    { user: recipientId }
                ]
            });
            
            await chatRoom.save();
            await chatRoom.populate('participants.user', 'firstName lastName avatar email');
        }

        res.json({
            success: true,
            chatRoom
        });
    } catch (error) {
        console.error('Create direct chat error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể tạo chat'
        });
    }
});

// Get messages for a specific chat room
router.get('/:chatRoomId/messages', auth, async (req, res) => {
    try {
        const { chatRoomId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const skip = (page - 1) * limit;

        // Verify user is participant
        const chatRoom = await ChatRoom.findById(chatRoomId);
        if (!chatRoom || !chatRoom.isParticipant(req.user._id)) {
            return res.status(403).json({
                success: false,
                error: 'Không có quyền truy cập chat này'
            });
        }

        const messages = await Message.find({
            chatRoom: chatRoomId,
            isDeleted: false
        })
        .populate('sender', 'firstName lastName avatar')
        .populate('replyTo')
        .populate('reactions.user', 'firstName lastName avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

        const totalMessages = await Message.countDocuments({
            chatRoom: chatRoomId,
            isDeleted: false
        });

        res.json({
            success: true,
            messages: messages.reverse(), // Return in chronological order
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalMessages / limit),
                totalMessages,
                hasNext: skip + messages.length < totalMessages,
                hasPrev: page > 1
            }
        });
    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể tải tin nhắn'
        });
    }
});

// Send message (REST endpoint as backup)
router.post('/:chatRoomId/messages', auth, async (req, res) => {
    try {
        const { chatRoomId } = req.params;
        const { content, messageType = 'text', replyTo } = req.body;

        if (!content || content.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Nội dung tin nhắn không được để trống'
            });
        }

        // Verify user is participant
        const chatRoom = await ChatRoom.findById(chatRoomId);
        if (!chatRoom || !chatRoom.isParticipant(req.user._id)) {
            return res.status(403).json({
                success: false,
                error: 'Không có quyền gửi tin nhắn trong chat này'
            });
        }

        // Create message
        const message = new Message({
            chatRoom: chatRoomId,
            sender: req.user._id,
            content: content.trim(),
            messageType,
            replyTo: replyTo || null
        });

        await message.save();
        await message.populate('sender', 'firstName lastName avatar');
        
        if (replyTo) {
            await message.populate('replyTo');
        }

        // Update chat room
        chatRoom.lastMessage = message._id;
        chatRoom.lastActivity = new Date();
        await chatRoom.save();

        res.json({
            success: true,
            message
        });
    } catch (error) {
        console.error('Send message error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể gửi tin nhắn'
        });
    }
});

// Mark messages as read
router.post('/:chatRoomId/mark-read', auth, async (req, res) => {
    try {
        const { chatRoomId } = req.params;
        
        // Verify user is participant
        const chatRoom = await ChatRoom.findById(chatRoomId);
        if (!chatRoom || !chatRoom.isParticipant(req.user._id)) {
            return res.status(403).json({
                success: false,
                error: 'Không có quyền truy cập chat này'
            });
        }

        // Mark all unread messages as read
        await Message.updateMany(
            { 
                chatRoom: chatRoomId, 
                'readBy.user': { $ne: req.user._id } 
            },
            { 
                $push: { readBy: { user: req.user._id } } 
            }
        );

        res.json({
            success: true,
            message: 'Đã đánh dấu tin nhắn đã đọc'
        });
    } catch (error) {
        console.error('Mark read error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể đánh dấu tin nhắn đã đọc'
        });
    }
});

// Delete message
router.delete('/messages/:messageId', auth, async (req, res) => {
    try {
        const { messageId } = req.params;
        
        const message = await Message.findOne({
            _id: messageId,
            sender: req.user._id
        });

        if (!message) {
            return res.status(404).json({
                success: false,
                error: 'Tin nhắn không tồn tại hoặc bạn không có quyền xóa'
            });
        }

        message.isDeleted = true;
        message.deletedAt = new Date();
        await message.save();

        res.json({
            success: true,
            message: 'Đã xóa tin nhắn'
        });
    } catch (error) {
        console.error('Delete message error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể xóa tin nhắn'
        });
    }
});

// Get chat room info
router.get('/:chatRoomId', auth, async (req, res) => {
    try {
        const { chatRoomId } = req.params;
        
        const chatRoom = await ChatRoom.findById(chatRoomId)
            .populate('participants.user', 'firstName lastName avatar email');
        
        if (!chatRoom || !chatRoom.isParticipant(req.user._id)) {
            return res.status(403).json({
                success: false,
                error: 'Không có quyền truy cập chat này'
            });
        }

        res.json({
            success: true,
            chatRoom
        });
    } catch (error) {
        console.error('Get chat room info error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể tải thông tin chat'
        });
    }
});

module.exports = router;
