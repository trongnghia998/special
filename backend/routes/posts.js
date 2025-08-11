const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const auth = require('../middleware/auth');

// Create a new post
router.post('/', auth, async (req, res) => {
    try {
        const { content, images, visibility, tags, location } = req.body;
        
        // Validation
        if (!content || content.trim().length === 0) {
            return res.status(400).json({ error: 'Content is required' });
        }
        
        if (content.length > 2000) {
            return res.status(400).json({ error: 'Content too long (max 2000 characters)' });
        }

        const post = new Post({
            author: req.user._id,
            content: content.trim(),
            images: images || [],
            visibility: visibility || 'public',
            tags: tags || [],
            location: location || null
        });

        await post.save();
        
        // Populate author info
        await post.populate('author', 'firstName lastName avatar email');
        
        res.status(201).json({
            success: true,
            post: post
        });
    } catch (error) {
        console.error('Error creating post:', error);
        res.status(500).json({ error: 'Failed to create post' });
    }
});

// Get feed posts (with pagination)
router.get('/feed', auth, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const posts = await Post.find({
            $or: [
                { visibility: 'public' },
                { author: req.user._id }
                // TODO: Add friends-only posts when friend system is implemented
            ]
        })
        .populate('author', 'firstName lastName avatar email')
        .populate('comments.user', 'firstName lastName avatar')
        .populate('likes.user', 'firstName lastName avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

        const totalPosts = await Post.countDocuments({
            $or: [
                { visibility: 'public' },
                { author: req.user._id }
            ]
        });

        res.json({
            success: true,
            posts: posts,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalPosts / limit),
                totalPosts: totalPosts,
                hasNext: page < Math.ceil(totalPosts / limit),
                hasPrev: page > 1
            }
        });
    } catch (error) {
        console.error('Error fetching feed:', error);
        res.status(500).json({ error: 'Failed to fetch posts' });
    }
});

// Get posts by specific user
router.get('/user/:userId', auth, async (req, res) => {
    try {
        const { userId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const posts = await Post.find({
            author: userId,
            $or: [
                { visibility: 'public' },
                { author: req.user._id } // User can see their own private posts
            ]
        })
        .populate('author', 'firstName lastName avatar email')
        .populate('comments.user', 'firstName lastName avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

        res.json({
            success: true,
            posts: posts
        });
    } catch (error) {
        console.error('Error fetching user posts:', error);
        res.status(500).json({ error: 'Failed to fetch user posts' });
    }
});

// Like/Unlike a post
router.post('/:postId/like', auth, async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user._id;

        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        const existingLike = post.likes.find(like => like.user.toString() === userId.toString());
        
        if (existingLike) {
            // Unlike
            post.likes = post.likes.filter(like => like.user.toString() !== userId.toString());
        } else {
            // Like
            post.likes.push({ user: userId });
        }

        await post.save();
        await post.populate('likes.user', 'firstName lastName avatar');

        res.json({
            success: true,
            liked: !existingLike,
            likeCount: post.likes.length,
            likes: post.likes
        });
    } catch (error) {
        console.error('Error liking post:', error);
        res.status(500).json({ error: 'Failed to like post' });
    }
});

// Add comment to post
router.post('/:postId/comment', auth, async (req, res) => {
    try {
        const { postId } = req.params;
        const { content } = req.body;

        if (!content || content.trim().length === 0) {
            return res.status(400).json({ error: 'Comment content is required' });
        }

        if (content.length > 500) {
            return res.status(400).json({ error: 'Comment too long (max 500 characters)' });
        }

        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        post.comments.push({
            user: req.user._id,
            content: content.trim()
        });

        await post.save();
        await post.populate('comments.user', 'firstName lastName avatar');

        res.status(201).json({
            success: true,
            comment: post.comments[post.comments.length - 1],
            commentCount: post.comments.length
        });
    } catch (error) {
        console.error('Error adding comment:', error);
        res.status(500).json({ error: 'Failed to add comment' });
    }
});

// Delete a post (author only)
router.delete('/:postId', auth, async (req, res) => {
    try {
        const { postId } = req.params;

        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        // Check if user is the author
        if (post.author.toString() !== req.user._id.toString()) {
            return res.status(403).json({ error: 'Not authorized to delete this post' });
        }

        await Post.findByIdAndDelete(postId);

        res.json({
            success: true,
            message: 'Post deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting post:', error);
        res.status(500).json({ error: 'Failed to delete post' });
    }
});

// Get single post by ID
router.get('/:postId', auth, async (req, res) => {
    try {
        const { postId } = req.params;

        const post = await Post.findById(postId)
            .populate('author', 'firstName lastName avatar email')
            .populate('comments.user', 'firstName lastName avatar')
            .populate('likes.user', 'firstName lastName avatar');

        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        res.json({
            success: true,
            post: post
        });
    } catch (error) {
        console.error('Error fetching post:', error);
        res.status(500).json({ error: 'Failed to fetch post' });
    }
});

module.exports = router;
