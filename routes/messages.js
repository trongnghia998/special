const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const Message = require('../models/Message');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/messages/conversations
// @desc    Get user's conversations list
// @access  Private
router.get('/conversations', auth, [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const conversations = await Message.getUserConversations(req.user.userId, page, limit);

    res.json({
      success: true,
      conversations,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/messages/conversation/:userId
// @desc    Get conversation with specific user
// @access  Private
router.get('/conversation/:userId', auth, [
  param('userId').isMongoId().withMessage('ID người dùng không hợp lệ'),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: errors.array()
      });
    }

    const { userId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Check if the other user exists
    const otherUser = await User.findById(userId);
    if (!otherUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    const messages = await Message.getConversation(req.user.userId, userId, page, limit);

    // Mark messages as read
    await Message.markConversationAsRead(req.user.userId, userId);

    res.json({
      success: true,
      messages: messages.reverse(), // Reverse to show oldest first
      otherUser: {
        _id: otherUser._id,
        firstName: otherUser.firstName,
        lastName: otherUser.lastName,
        username: otherUser.username,
        avatar: otherUser.avatar,
        isOnline: otherUser.isOnline,
        lastSeen: otherUser.lastSeen
      },
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   POST /api/messages
// @desc    Send new message
// @access  Private
router.post('/', auth, [
  body('recipient').isMongoId().withMessage('ID người nhận không hợp lệ'),
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Nội dung tin nhắn phải có từ 1-1000 ký tự'),
  body('messageType').optional().isIn(['text', 'image', 'video', 'file', 'voice', 'location']),
  body('replyTo').optional().isMongoId().withMessage('ID tin nhắn trả lời không hợp lệ')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: errors.array()
      });
    }

    const { recipient, content, messageType = 'text', media, location, replyTo } = req.body;

    // Check if recipient exists
    const recipientUser = await User.findById(recipient);
    if (!recipientUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người nhận'
      });
    }

    // Prevent sending message to self
    if (recipient === req.user.userId) {
      return res.status(400).json({
        success: false,
        message: 'Không thể gửi tin nhắn cho chính mình'
      });
    }

    // Check if reply message exists
    if (replyTo) {
      const replyMessage = await Message.findById(replyTo);
      if (!replyMessage) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy tin nhắn để trả lời'
        });
      }
    }

    const message = new Message({
      sender: req.user.userId,
      recipient,
      content,
      messageType,
      media,
      location,
      replyTo
    });

    await message.save();

    await message.populate([
      { path: 'sender', select: 'firstName lastName username avatar' },
      { path: 'recipient', select: 'firstName lastName username avatar' },
      { path: 'replyTo' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Gửi tin nhắn thành công',
      data: message
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   PUT /api/messages/:messageId
// @desc    Edit message
// @access  Private
router.put('/:messageId', auth, [
  param('messageId').isMongoId().withMessage('ID tin nhắn không hợp lệ'),
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Nội dung tin nhắn phải có từ 1-1000 ký tự')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: errors.array()
      });
    }

    const message = await Message.findById(req.params.messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tin nhắn'
      });
    }

    // Check if user owns the message
    if (message.sender.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền chỉnh sửa tin nhắn này'
      });
    }

    // Check if message is not too old (only allow editing within 24 hours)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (message.createdAt < oneDayAgo) {
      return res.status(400).json({
        success: false,
        message: 'Không thể chỉnh sửa tin nhắn quá 24 giờ'
      });
    }

    // Save original content to edit history
    message.editHistory.push({
      content: message.content,
      editedAt: new Date()
    });

    message.content = req.body.content;
    message.isEdited = true;

    await message.save();

    res.json({
      success: true,
      message: 'Chỉnh sửa tin nhắn thành công',
      data: message
    });

  } catch (error) {
    console.error('Edit message error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   DELETE /api/messages/:messageId
// @desc    Delete message
// @access  Private
router.delete('/:messageId', auth, [
  param('messageId').isMongoId().withMessage('ID tin nhắn không hợp lệ'),
  body('deleteFor').optional().isIn(['self', 'everyone']).withMessage('Tùy chọn xóa không hợp lệ')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: errors.array()
      });
    }

    const message = await Message.findById(req.params.messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tin nhắn'
      });
    }

    const { deleteFor = 'self' } = req.body;

    // Check permissions for deleting for everyone
    if (deleteFor === 'everyone' && message.sender.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ người gửi mới có thể xóa tin nhắn cho mọi người'
      });
    }

    // Check if message is not too old for deletion for everyone (within 24 hours)
    if (deleteFor === 'everyone') {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      if (message.createdAt < oneDayAgo) {
        return res.status(400).json({
          success: false,
          message: 'Không thể xóa tin nhắn cho mọi người sau 24 giờ'
        });
      }
    }

    await message.softDelete(req.user.userId, deleteFor);

    const responseMessage = deleteFor === 'everyone' 
      ? 'Đã xóa tin nhắn cho mọi người'
      : 'Đã xóa tin nhắn cho bạn';

    res.json({
      success: true,
      message: responseMessage
    });

  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   POST /api/messages/:messageId/reaction
// @desc    Add/Update/Remove reaction to message
// @access  Private
router.post('/:messageId/reaction', auth, [
  param('messageId').isMongoId().withMessage('ID tin nhắn không hợp lệ'),
  body('emoji').trim().isLength({ min: 1, max: 10 }).withMessage('Emoji không hợp lệ')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: errors.array()
      });
    }

    const message = await Message.findById(req.params.messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tin nhắn'
      });
    }

    const result = message.addReaction(req.user.userId, req.body.emoji);
    await message.save();

    let responseMessage = 'Đã thêm phản ứng';
    if (result.updated) {
      responseMessage = 'Đã cập nhật phản ứng';
    } else if (result.removed) {
      responseMessage = 'Đã xóa phản ứng';
    }

    res.json({
      success: true,
      message: responseMessage,
      reaction: result
    });

  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/messages/unread-count
// @desc    Get unread messages count
// @access  Private
router.get('/unread-count', auth, async (req, res) => {
  try {
    const count = await Message.getUnreadCount(req.user.userId);

    res.json({
      success: true,
      unreadCount: count
    });

  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   PUT /api/messages/mark-read/:userId
// @desc    Mark all messages from a user as read
// @access  Private
router.put('/mark-read/:userId', auth, [
  param('userId').isMongoId().withMessage('ID người dùng không hợp lệ')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'ID người dùng không hợp lệ',
        errors: errors.array()
      });
    }

    await Message.markConversationAsRead(req.user.userId, req.params.userId);

    res.json({
      success: true,
      message: 'Đã đánh dấu tất cả tin nhắn là đã đọc'
    });

  } catch (error) {
    console.error('Mark messages as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/messages/search
// @desc    Search messages
// @access  Private
router.get('/search', auth, [
  query('q').trim().isLength({ min: 1 }).withMessage('Từ khóa tìm kiếm là bắt buộc'),
  query('userId').optional().isMongoId().withMessage('ID người dùng không hợp lệ'),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: errors.array()
      });
    }

    const { q, userId, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const searchRegex = new RegExp(q, 'i');
    
    let searchQuery = {
      $or: [
        { sender: req.user.userId },
        { recipient: req.user.userId }
      ],
      content: searchRegex,
      isDeleted: false,
      deletedFor: { $ne: req.user.userId }
    };

    // If specific user conversation search
    if (userId) {
      searchQuery.$or = [
        { sender: req.user.userId, recipient: userId },
        { sender: userId, recipient: req.user.userId }
      ];
    }

    const messages = await Message.find(searchQuery)
      .populate('sender', 'firstName lastName username avatar')
      .populate('recipient', 'firstName lastName username avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Message.countDocuments(searchQuery);

    res.json({
      success: true,
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Search messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

module.exports = router;
