const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const Post = require('../models/Post');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/posts
// @desc    Create new post
// @access  Private
router.post('/', auth, [
  body('content')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Nội dung bài viết phải có từ 1-2000 ký tự'),
  body('images').optional().isArray().withMessage('Hình ảnh phải là mảng'),
  body('video').optional().isObject().withMessage('Video phải là object'),
  body('location').optional().isObject().withMessage('Vị trí phải là object'),
  body('visibility').optional().isIn(['public', 'friends', 'private']).withMessage('Quyền riêng tư không hợp lệ')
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

    const { content, images, video, location, visibility = 'public' } = req.body;

    const post = new Post({
      author: req.user.userId,
      content,
      images: images || [],
      video,
      location,
      visibility
    });

    await post.save();

    // Add post to user's posts array
    await User.findByIdAndUpdate(req.user.userId, {
      $push: { posts: post._id }
    });

    // Populate author information
    await post.populate('author', 'firstName lastName username avatar isVerified');

    res.status(201).json({
      success: true,
      message: 'Đăng bài thành công',
      post
    });

  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/posts/feed
// @desc    Get user feed
// @access  Private
router.get('/feed', auth, [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const currentUser = await User.findById(req.user.userId).select('following');
    
    // Get posts from user and people they follow
    const followingIds = [...currentUser.following, req.user.userId];

    const posts = await Post.find({
      author: { $in: followingIds },
      visibility: { $in: ['public', 'friends'] },
      isHidden: false
    })
    .populate('author', 'firstName lastName username avatar isVerified')
    .populate('comments.user', 'firstName lastName username avatar')
    .populate('likes.user', 'firstName lastName username')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

    const total = await Post.countDocuments({
      author: { $in: followingIds },
      visibility: { $in: ['public', 'friends'] },
      isHidden: false
    });

    res.json({
      success: true,
      posts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get feed error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/posts/trending
// @desc    Get trending posts
// @access  Public
router.get('/trending', [
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const trendingPosts = await Post.getTrendingPosts(parseInt(limit));

    res.json({
      success: true,
      posts: trendingPosts
    });

  } catch (error) {
    console.error('Get trending posts error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/posts/:postId
// @desc    Get single post
// @access  Public
router.get('/:postId', [
  param('postId').isMongoId().withMessage('ID bài viết không hợp lệ')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'ID bài viết không hợp lệ',
        errors: errors.array()
      });
    }

    const post = await Post.findById(req.params.postId)
      .populate('author', 'firstName lastName username avatar isVerified')
      .populate('comments.user', 'firstName lastName username avatar')
      .populate('comments.replies.user', 'firstName lastName username avatar')
      .populate('likes.user', 'firstName lastName username')
      .populate('shares.user', 'firstName lastName username');

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài viết'
      });
    }

    if (post.isHidden) {
      return res.status(404).json({
        success: false,
        message: 'Bài viết không khả dụng'
      });
    }

    res.json({
      success: true,
      post
    });

  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   PUT /api/posts/:postId
// @desc    Update post
// @access  Private
router.put('/:postId', auth, [
  param('postId').isMongoId().withMessage('ID bài viết không hợp lệ'),
  body('content').optional().trim().isLength({ min: 1, max: 2000 })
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

    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài viết'
      });
    }

    // Check if user owns the post
    if (post.author.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền chỉnh sửa bài viết này'
      });
    }

    // Save original content to edit history
    if (req.body.content && req.body.content !== post.content) {
      post.editHistory.push({
        content: post.content,
        editedAt: new Date()
      });
      post.content = req.body.content;
      post.isEdited = true;
    }

    // Update other fields
    const allowedUpdates = ['visibility', 'location'];
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        post[field] = req.body[field];
      }
    });

    await post.save();

    await post.populate('author', 'firstName lastName username avatar isVerified');

    res.json({
      success: true,
      message: 'Cập nhật bài viết thành công',
      post
    });

  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   DELETE /api/posts/:postId
// @desc    Delete post
// @access  Private
router.delete('/:postId', auth, [
  param('postId').isMongoId().withMessage('ID bài viết không hợp lệ')
], async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài viết'
      });
    }

    // Check if user owns the post
    if (post.author.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền xóa bài viết này'
      });
    }

    await post.deleteOne();

    // Remove post from user's posts array
    await User.findByIdAndUpdate(req.user.userId, {
      $pull: { posts: req.params.postId }
    });

    res.json({
      success: true,
      message: 'Xóa bài viết thành công'
    });

  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   POST /api/posts/:postId/like
// @desc    Like/Unlike post
// @access  Private
router.post('/:postId/like', auth, [
  param('postId').isMongoId().withMessage('ID bài viết không hợp lệ')
], async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài viết'
      });
    }

    const result = post.toggleLike(req.user.userId);
    await post.save();

    res.json({
      success: true,
      ...result,
      likeCount: post.likeCount
    });

  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   POST /api/posts/:postId/comment
// @desc    Add comment to post
// @access  Private
router.post('/:postId/comment', auth, [
  param('postId').isMongoId().withMessage('ID bài viết không hợp lệ'),
  body('content').trim().isLength({ min: 1, max: 500 }).withMessage('Bình luận phải có từ 1-500 ký tự')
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

    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài viết'
      });
    }

    const comment = post.addComment(req.user.userId, req.body.content);
    await post.save();

    await post.populate('comments.user', 'firstName lastName username avatar');

    const newComment = post.comments.id(comment._id);

    res.status(201).json({
      success: true,
      message: 'Thêm bình luận thành công',
      comment: newComment,
      commentCount: post.commentCount
    });

  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   POST /api/posts/:postId/share
// @desc    Share post
// @access  Private
router.post('/:postId/share', auth, [
  param('postId').isMongoId().withMessage('ID bài viết không hợp lệ'),
  body('message').optional().isLength({ max: 200 }).withMessage('Tin nhắn chia sẻ không được vượt quá 200 ký tự')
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

    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài viết'
      });
    }

    const result = post.addShare(req.user.userId, req.body.message);
    await post.save();

    res.json({
      success: true,
      ...result,
      shareCount: post.shareCount
    });

  } catch (error) {
    console.error('Share post error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/posts/user/:userId
// @desc    Get user's posts
// @access  Public
router.get('/user/:userId', [
  param('userId').isMongoId().withMessage('ID người dùng không hợp lệ'),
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

    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    // Check if profile is private
    let visibilityFilter = ['public'];
    if (req.user && (req.user.userId === userId || user.followers.includes(req.user.userId))) {
      visibilityFilter.push('friends');
    }
    if (req.user && req.user.userId === userId) {
      visibilityFilter.push('private');
    }

    const posts = await Post.find({
      author: userId,
      visibility: { $in: visibilityFilter },
      isHidden: false
    })
    .populate('author', 'firstName lastName username avatar isVerified')
    .populate('comments.user', 'firstName lastName username avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

    const total = await Post.countDocuments({
      author: userId,
      visibility: { $in: visibilityFilter },
      isHidden: false
    });

    res.json({
      success: true,
      posts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/posts/search
// @desc    Search posts
// @access  Public
router.get('/search', [
  query('q').trim().isLength({ min: 1 }).withMessage('Từ khóa tìm kiếm là bắt buộc'),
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

    const { q, page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const searchRegex = new RegExp(q, 'i');

    const posts = await Post.find({
      $or: [
        { content: searchRegex },
        { tags: { $in: [q.toLowerCase()] } }
      ],
      visibility: 'public',
      isHidden: false
    })
    .populate('author', 'firstName lastName username avatar isVerified')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

    const total = await Post.countDocuments({
      $or: [
        { content: searchRegex },
        { tags: { $in: [q.toLowerCase()] } }
      ],
      visibility: 'public',
      isHidden: false
    });

    res.json({
      success: true,
      posts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Search posts error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

module.exports = router;
