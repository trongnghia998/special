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

// Get trending posts (most liked/commented recently)
router.get('/trending', auth, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        // Get posts from last 7 days
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);

        const posts = await Post.find({
            createdAt: { $gte: weekAgo },
            visibility: 'public'
        })
        .populate('author', 'firstName lastName avatar email')
        .populate('comments.user', 'firstName lastName avatar')
        .populate('likes.user', 'firstName lastName avatar')
        .sort({ createdAt: -1 }) // Simple sort by creation date
        .skip(skip)
        .limit(limit);

        // Add engagement score and sort in JavaScript
        const postsWithScore = posts.map(post => {
            const likesCount = post.likes ? post.likes.length : 0;
            const commentsCount = post.comments ? post.comments.length : 0;
            const hoursOld = (Date.now() - post.createdAt) / (1000 * 60 * 60);
            
            // Trending score: (likes * 2 + comments * 3) / (hours + 1)
            const engagementScore = (likesCount * 2 + commentsCount * 3) / (hoursOld + 1);
            
            return {
                ...post.toObject(),
                engagementScore,
                likesCount,
                commentsCount
            };
        }).sort((a, b) => b.engagementScore - a.engagementScore);

        res.json({
            success: true,
            posts: postsWithScore,
            totalFound: postsWithScore.length
        });
    } catch (error) {
        console.error('Error fetching trending posts:', error);
        res.status(500).json({ error: 'Failed to fetch trending posts' });
    }
});

// Get trending topics (hashtags)
router.get('/trending-topics', auth, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        
        // Get posts from last 3 days
        const threeDaysAgo = new Date();
        threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

        const posts = await Post.find({
            createdAt: { $gte: threeDaysAgo },
            visibility: 'public',
            tags: { $exists: true, $ne: [] }
        }).select('tags content createdAt');

        // Count hashtag occurrences
        const tagCounts = {};
        const trendingTopics = [];
        
        posts.forEach(post => {
            // Extract hashtags from content
            const contentHashtags = (post.content.match(/#\w+/g) || []).map(tag => tag.toLowerCase());
            const allTags = [...(post.tags || []), ...contentHashtags];
            
            allTags.forEach(tag => {
                const normalizedTag = tag.replace('#', '').toLowerCase();
                if (normalizedTag.length > 1) { // Ignore single character tags
                    tagCounts[normalizedTag] = (tagCounts[normalizedTag] || 0) + 1;
                }
            });
        });

        // Convert to array and sort by count
        const sortedTags = Object.entries(tagCounts)
            .map(([tag, count]) => ({
                topic: tag,
                hashtag: `#${tag}`,
                postCount: count,
                category: getCategoryForTag(tag)
            }))
            .sort((a, b) => b.postCount - a.postCount)
            .slice(0, limit);

        // If no trending topics from posts, add some default ones
        if (sortedTags.length === 0) {
            const defaultTopics = [
                { topic: 'socialmedia', hashtag: '#socialmedia', postCount: 0, category: 'Technology' },
                { topic: 'friendship', hashtag: '#friendship', postCount: 0, category: 'Lifestyle' },
                { topic: 'photography', hashtag: '#photography', postCount: 0, category: 'Arts' },
                { topic: 'travel', hashtag: '#travel', postCount: 0, category: 'Lifestyle' },
                { topic: 'food', hashtag: '#food', postCount: 0, category: 'Lifestyle' }
            ];
            
            res.json({
                success: true,
                topics: defaultTopics,
                totalFound: defaultTopics.length,
                note: 'Default trending topics (no recent activity found)'
            });
        } else {
            res.json({
                success: true,
                topics: sortedTags,
                totalFound: sortedTags.length
            });
        }
    } catch (error) {
        console.error('Error fetching trending topics:', error);
        res.status(500).json({ error: 'Failed to fetch trending topics' });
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

// Helper function to categorize tags
function getCategoryForTag(tag) {
    const categories = {
        'technology': ['tech', 'ai', 'coding', 'programming', 'software', 'app', 'digital'],
        'lifestyle': ['life', 'daily', 'mood', 'selfie', 'food', 'travel', 'fitness', 'health'],
        'entertainment': ['music', 'movie', 'game', 'fun', 'party', 'entertainment', 'show'],
        'business': ['work', 'business', 'career', 'money', 'startup', 'entrepreneur'],
        'arts': ['art', 'design', 'photography', 'creative', 'drawing', 'painting'],
        'sports': ['sport', 'football', 'basketball', 'gym', 'workout', 'fitness'],
        'education': ['study', 'school', 'university', 'learning', 'education', 'book']
    };
    
    for (const [category, keywords] of Object.entries(categories)) {
        if (keywords.some(keyword => tag.includes(keyword))) {
            return category.charAt(0).toUpperCase() + category.slice(1);
        }
    }
    
    return 'General';
}

module.exports = router;
