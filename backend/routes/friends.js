const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { Friendship, Notification } = require('../models/Friendship');
const User = require('../models/User');

// Get friends list
router.get('/', auth, async (req, res) => {
    try {
        const friends = await Friendship.getFriends(req.user._id);
        
        res.json({
            success: true,
            friends,
            count: friends.length
        });
    } catch (error) {
        console.error('Get friends error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể tải danh sách bạn bè'
        });
    }
});

// Get pending friend requests
router.get('/requests', auth, async (req, res) => {
    try {
        const pendingRequests = await Friendship.getPendingRequests(req.user._id);
        
        res.json({
            success: true,
            requests: pendingRequests,
            count: pendingRequests.length
        });
    } catch (error) {
        console.error('Get friend requests error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể tải lời mời kết bạn'
        });
    }
});

// Get sent friend requests  
router.get('/requests/sent', auth, async (req, res) => {
    try {
        const sentRequests = await Friendship.find({
            requester: req.user._id,
            status: 'pending'
        }).populate('recipient', 'firstName lastName avatar email');
        
        res.json({
            success: true,
            requests: sentRequests,
            count: sentRequests.length
        });
    } catch (error) {
        console.error('Get sent requests error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể tải lời mời đã gửi'
        });
    }
});

// Send friend request
router.post('/request', auth, async (req, res) => {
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
                error: 'Không thể gửi lời mời kết bạn cho chính mình'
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

        // Send friend request
        const friendship = await Friendship.sendFriendRequest(req.user._id, recipientId);
        
        // Create notification
        await Notification.createNotification({
            recipient: recipientId,
            sender: req.user._id,
            type: 'friend_request',
            title: 'Lời mời kết bạn mới',
            message: `${req.user.firstName} ${req.user.lastName} đã gửi lời mời kết bạn cho bạn`,
            actionUrl: '/friends/requests'
        });

        res.json({
            success: true,
            friendship,
            message: 'Đã gửi lời mời kết bạn'
        });
    } catch (error) {
        console.error('Send friend request error:', error);
        
        if (error.message.includes('already')) {
            return res.status(400).json({
                success: false,
                error: error.message
            });
        }
        
        res.status(500).json({
            success: false,
            error: 'Không thể gửi lời mời kết bạn'
        });
    }
});

// Accept friend request
router.post('/accept', auth, async (req, res) => {
    try {
        const { requesterId } = req.body;
        
        if (!requesterId) {
            return res.status(400).json({
                success: false,
                error: 'requesterId is required'
            });
        }

        const friendship = await Friendship.acceptFriendRequest(requesterId, req.user._id);
        
        // Create notification for requester
        await Notification.createNotification({
            recipient: requesterId,
            sender: req.user._id,
            type: 'friend_accepted',
            title: 'Lời mời kết bạn được chấp nhận',
            message: `${req.user.firstName} ${req.user.lastName} đã chấp nhận lời mời kết bạn của bạn`,
            actionUrl: '/friends'
        });

        res.json({
            success: true,
            friendship,
            message: 'Đã chấp nhận lời mời kết bạn'
        });
    } catch (error) {
        console.error('Accept friend request error:', error);
        
        if (error.message.includes('not found')) {
            return res.status(404).json({
                success: false,
                error: 'Lời mời kết bạn không tồn tại'
            });
        }
        
        res.status(500).json({
            success: false,
            error: 'Không thể chấp nhận lời mời kết bạn'
        });
    }
});

// Decline friend request
router.post('/decline', auth, async (req, res) => {
    try {
        const { requesterId } = req.body;
        
        const friendship = await Friendship.findOneAndUpdate(
            {
                requester: requesterId,
                recipient: req.user._id,
                status: 'pending'
            },
            {
                status: 'declined',
                responseDate: new Date()
            },
            { new: true }
        );

        if (!friendship) {
            return res.status(404).json({
                success: false,
                error: 'Lời mời kết bạn không tồn tại'
            });
        }

        res.json({
            success: true,
            friendship,
            message: 'Đã từ chối lời mời kết bạn'
        });
    } catch (error) {
        console.error('Decline friend request error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể từ chối lời mời kết bạn'
        });
    }
});

// Cancel sent friend request
router.post('/cancel', auth, async (req, res) => {
    try {
        const { recipientId } = req.body;
        
        const friendship = await Friendship.findOneAndDelete({
            requester: req.user._id,
            recipient: recipientId,
            status: 'pending'
        });

        if (!friendship) {
            return res.status(404).json({
                success: false,
                error: 'Lời mời kết bạn không tồn tại'
            });
        }

        res.json({
            success: true,
            message: 'Đã hủy lời mời kết bạn'
        });
    } catch (error) {
        console.error('Cancel friend request error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể hủy lời mời kết bạn'
        });
    }
});

// Remove friend
router.delete('/:friendId', auth, async (req, res) => {
    try {
        const { friendId } = req.params;
        
        const friendship = await Friendship.findOneAndDelete({
            $or: [
                { requester: req.user._id, recipient: friendId, status: 'accepted' },
                { requester: friendId, recipient: req.user._id, status: 'accepted' }
            ]
        });

        if (!friendship) {
            return res.status(404).json({
                success: false,
                error: 'Mối quan hệ bạn bè không tồn tại'
            });
        }

        res.json({
            success: true,
            message: 'Đã hủy kết bạn'
        });
    } catch (error) {
        console.error('Remove friend error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể hủy kết bạn'
        });
    }
});

// Check friendship status
router.get('/status/:userId', auth, async (req, res) => {
    try {
        const { userId } = req.params;
        
        if (userId === req.user._id.toString()) {
            return res.json({
                success: true,
                status: 'self'
            });
        }

        const friendship = await Friendship.findOne({
            $or: [
                { requester: req.user._id, recipient: userId },
                { requester: userId, recipient: req.user._id }
            ]
        });

        if (!friendship) {
            return res.json({
                success: true,
                status: 'none'
            });
        }

        let status = friendship.status;
        let direction = null;

        if (status === 'pending') {
            direction = friendship.requester.toString() === req.user._id.toString() ? 'sent' : 'received';
        }

        res.json({
            success: true,
            status,
            direction,
            friendship
        });
    } catch (error) {
        console.error('Check friendship status error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể kiểm tra trạng thái bạn bè'
        });
    }
});

// Search users (for finding friends)
router.get('/search', auth, async (req, res) => {
    try {
        const { q, limit = 20 } = req.query;
        
        if (!q || q.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Từ khóa tìm kiếm không được để trống'
            });
        }

        const searchRegex = new RegExp(q.trim(), 'i');
        
        const users = await User.find({
            _id: { $ne: req.user._id }, // Exclude current user
            $or: [
                { firstName: searchRegex },
                { lastName: searchRegex },
                { email: searchRegex }
            ]
        })
        .select('firstName lastName email avatar')
        .limit(parseInt(limit));

        // Get friendship status for each user
        const usersWithStatus = await Promise.all(
            users.map(async (user) => {
                const friendship = await Friendship.findOne({
                    $or: [
                        { requester: req.user._id, recipient: user._id },
                        { requester: user._id, recipient: req.user._id }
                    ]
                });

                let status = 'none';
                let direction = null;

                if (friendship) {
                    status = friendship.status;
                    if (status === 'pending') {
                        direction = friendship.requester.toString() === req.user._id.toString() ? 'sent' : 'received';
                    }
                }

                return {
                    ...user.toObject(),
                    friendshipStatus: status,
                    friendshipDirection: direction
                };
            })
        );

        res.json({
            success: true,
            users: usersWithStatus,
            count: usersWithStatus.length
        });
    } catch (error) {
        console.error('Search users error:', error);
        res.status(500).json({
            success: false,
            error: 'Không thể tìm kiếm người dùng'
        });
    }
});

module.exports = router;
