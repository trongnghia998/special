const express = require('express');
const { body, query, validationResult } = require('express-validator');
const User = require('../models/User');
const Post = require('../models/Post');
const auth = require('../middleware/auth');
const AvatarGenerator = require('../utils/avatarGenerator');

const router = express.Router();

// @route   GET /api/users/profile/:userId
// @desc    Get user profile
// @access  Public
router.get('/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId)
      .populate('followers', 'firstName lastName username avatar isVerified')
      .populate('following', 'firstName lastName username avatar isVerified')
      .populate({
        path: 'posts',
        populate: {
          path: 'author',
          select: 'firstName lastName username avatar isVerified'
        },
        options: { sort: { createdAt: -1 }, limit: 10 }
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    // Check if profile is private and user is not following
    if (req.user && user.isPrivate && !user.followers.some(f => f._id.toString() === req.user.userId)) {
      return res.json({
        success: true,
        user: {
          _id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          avatar: user.avatar,
          isVerified: user.isVerified,
          isPrivate: user.isPrivate,
          followerCount: user.followerCount,
          followingCount: user.followingCount,
          postCount: user.postCount
        },
        isPrivate: true,
        message: 'Tài khoản này ở chế độ riêng tư'
      });
    }

    res.json({
      success: true,
      user
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, [
  body('firstName').optional().trim().isLength({ min: 1, max: 50 }),
  body('lastName').optional().trim().isLength({ min: 1, max: 50 }),
  body('bio').optional().isLength({ max: 500 }),
  body('location').optional().isLength({ max: 100 }),
  body('website').optional().isLength({ max: 200 })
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

    const updates = {};
    const allowedFields = ['firstName', 'lastName', 'bio', 'location', 'website', 'isPrivate'];
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      updates,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Cập nhật hồ sơ thành công',
      user
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   POST /api/users/follow/:userId
// @desc    Follow/Unfollow user
// @access  Private
router.post('/follow/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.userId;

    if (userId === currentUserId) {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể theo dõi chính mình'
      });
    }

    const userToFollow = await User.findById(userId);
    const currentUser = await User.findById(currentUserId);

    if (!userToFollow) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    const isFollowing = currentUser.following.includes(userId);

    if (isFollowing) {
      // Unfollow
      currentUser.following.pull(userId);
      userToFollow.followers.pull(currentUserId);
      
      await currentUser.save();
      await userToFollow.save();

      res.json({
        success: true,
        message: 'Đã bỏ theo dõi',
        isFollowing: false
      });
    } else {
      // Follow
      currentUser.following.push(userId);
      userToFollow.followers.push(currentUserId);
      
      await currentUser.save();
      await userToFollow.save();

      res.json({
        success: true,
        message: 'Đã theo dõi',
        isFollowing: true
      });
    }

  } catch (error) {
    console.error('Follow error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/users/search
// @desc    Search users
// @access  Public
router.get('/search', [
  query('q').trim().isLength({ min: 1 }).withMessage('Từ khóa tìm kiếm là bắt buộc'),
  query('page').optional().isInt({ min: 1 }).withMessage('Trang phải là số nguyên dương'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Giới hạn phải từ 1-50')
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

    const { q, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const searchRegex = new RegExp(q, 'i');

    const users = await User.find({
      $or: [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { username: searchRegex }
      ]
    })
    .select('firstName lastName username avatar bio isVerified followerCount')
    .skip(skip)
    .limit(parseInt(limit))
    .sort({ isVerified: -1, followerCount: -1 });

    const total = await User.countDocuments({
      $or: [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { username: searchRegex }
      ]
    });

    res.json({
      success: true,
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/users/suggestions
// @desc    Get friend suggestions
// @access  Private
router.get('/suggestions', auth, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId).select('following');
    
    // Get users that current user is not following and not themselves
    const suggestions = await User.find({
      _id: { 
        $ne: req.user.userId,
        $nin: currentUser.following
      }
    })
    .select('firstName lastName username avatar bio isVerified followerCount')
    .sort({ followerCount: -1, isVerified: -1 })
    .limit(10);

    res.json({
      success: true,
      suggestions
    });

  } catch (error) {
    console.error('Get suggestions error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/users/:userId/followers
// @desc    Get user followers
// @access  Public
router.get('/:userId/followers', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    const followers = await User.find({
      _id: { $in: user.followers }
    })
    .select('firstName lastName username avatar bio isVerified')
    .skip(skip)
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });

    res.json({
      success: true,
      followers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: user.followers.length,
        pages: Math.ceil(user.followers.length / limit)
      }
    });

  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/users/:userId/following
// @desc    Get user following
// @access  Public
router.get('/:userId/following', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    const following = await User.find({
      _id: { $in: user.following }
    })
    .select('firstName lastName username avatar bio isVerified')
    .skip(skip)
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });

    res.json({
      success: true,
      following,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: user.following.length,
        pages: Math.ceil(user.following.length / limit)
      }
    });

  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/users/avatar-options
// @desc    Get avatar options for current user
// @access  Private
router.get('/avatar-options', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    const avatarOptions = user.generateAvatarOptions();

    res.json({
      success: true,
      message: 'Lấy tùy chọn avatar thành công',
      data: {
        current: user.avatar,
        options: avatarOptions,
        previewSet: AvatarGenerator.generatePreviewSet(user.firstName, user.lastName, user._id)
      }
    });

  } catch (error) {
    console.error('Get avatar options error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   PUT /api/users/avatar-style
// @desc    Update user avatar with a specific style
// @access  Private
router.put('/avatar-style', auth, [
  body('style').isIn(['default', 'ui-avatars', 'dicebear', 'robohash', 'gravatar', 'multiavatar'])
    .withMessage('Style avatar không hợp lệ')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Style avatar không hợp lệ',
        errors: errors.array()
      });
    }

    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    const newAvatar = user.setAvatarStyle(req.body.style);
    await user.save();

    res.json({
      success: true,
      message: 'Cập nhật style avatar thành công',
      data: {
        avatar: newAvatar,
        style: req.body.style
      }
    });

  } catch (error) {
    console.error('Update avatar style error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   POST /api/users/generate-new-avatar
// @desc    Generate new random avatar for user
// @access  Private
router.post('/generate-new-avatar', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    // Tạo avatar với random style
    const styles = ['ui-avatars', 'dicebear', 'multiavatar'];
    const randomStyle = styles[Math.floor(Math.random() * styles.length)];
    
    const newAvatar = user.setAvatarStyle(randomStyle);
    await user.save();

    res.json({
      success: true,
      message: 'Tạo avatar mới thành công',
      data: {
        avatar: newAvatar,
        style: randomStyle
      }
    });

  } catch (error) {
    console.error('Generate new avatar error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   PUT /api/users/avatar
// @desc    Update user avatar with custom URL
// @access  Private
router.put('/avatar', auth, [
  body('avatar').isURL().withMessage('Avatar phải là URL hợp lệ')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'URL avatar không hợp lệ',
        errors: errors.array()
      });
    }

    // Validate avatar URL
    if (!AvatarGenerator.isValidAvatarUrl(req.body.avatar)) {
      return res.status(400).json({
        success: false,
        message: 'URL avatar không hợp lệ hoặc không an toàn'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { avatar: req.body.avatar },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    res.json({
      success: true,
      message: 'Cập nhật avatar thành công',
      data: {
        avatar: user.avatar
      }
    });

  } catch (error) {
    console.error('Update avatar error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   PUT /api/users/cover-photo
// @desc    Update user cover photo
// @access  Private
router.put('/cover-photo', auth, [
  body('coverPhoto').isURL().withMessage('Ảnh bìa phải là URL hợp lệ')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'URL ảnh bìa không hợp lệ',
        errors: errors.array()
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { coverPhoto: req.body.coverPhoto },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Cập nhật ảnh bìa thành công',
      coverPhoto: user.coverPhoto
    });

  } catch (error) {
    console.error('Update cover photo error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

module.exports = router;
