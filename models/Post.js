const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: [true, 'Nội dung bài viết là bắt buộc'],
    maxlength: [2000, 'Nội dung không được vượt quá 2000 ký tự']
  },
  images: [{
    url: String,
    publicId: String,
    alt: String
  }],
  video: {
    url: String,
    publicId: String,
    thumbnail: String
  },
  likes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    content: {
      type: String,
      required: true,
      maxlength: [500, 'Bình luận không được vượt quá 500 ký tự']
    },
    likes: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    replies: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
      },
      content: {
        type: String,
        required: true,
        maxlength: [300, 'Phản hồi không được vượt quá 300 ký tự']
      },
      createdAt: {
        type: Date,
        default: Date.now
      }
    }],
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  shares: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    message: {
      type: String,
      maxlength: [200, 'Tin nhắn chia sẻ không được vượt quá 200 ký tự']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  location: {
    name: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  visibility: {
    type: String,
    enum: ['public', 'friends', 'private'],
    default: 'public'
  },
  isEdited: {
    type: Boolean,
    default: false
  },
  editHistory: [{
    content: String,
    editedAt: {
      type: Date,
      default: Date.now
    }
  }],
  reports: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  isReported: {
    type: Boolean,
    default: false
  },
  isHidden: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for better performance
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ tags: 1 });
postSchema.index({ 'location.coordinates': '2dsphere' });
postSchema.index({ visibility: 1, createdAt: -1 });

// Virtual for like count
postSchema.virtual('likeCount').get(function() {
  return this.likes.length;
});

// Virtual for comment count
postSchema.virtual('commentCount').get(function() {
  return this.comments.length;
});

// Virtual for share count
postSchema.virtual('shareCount').get(function() {
  return this.shares.length;
});

// Method to check if user liked the post
postSchema.methods.isLikedBy = function(userId) {
  return this.likes.some(like => like.user.toString() === userId.toString());
};

// Method to toggle like
postSchema.methods.toggleLike = function(userId) {
  const likeIndex = this.likes.findIndex(like => like.user.toString() === userId.toString());
  
  if (likeIndex > -1) {
    this.likes.splice(likeIndex, 1);
    return { liked: false, message: 'Đã bỏ thích' };
  } else {
    this.likes.push({ user: userId });
    return { liked: true, message: 'Đã thích' };
  }
};

// Method to add comment
postSchema.methods.addComment = function(userId, content) {
  this.comments.push({
    user: userId,
    content: content
  });
  return this.comments[this.comments.length - 1];
};

// Method to add share
postSchema.methods.addShare = function(userId, message) {
  this.shares.push({
    user: userId,
    message: message || ''
  });
  return { shared: true, message: 'Đã chia sẻ bài viết' };
};

// Static method to get trending posts
postSchema.statics.getTrendingPosts = function(limit = 10) {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  
  return this.aggregate([
    {
      $match: {
        createdAt: { $gte: oneDayAgo },
        visibility: 'public',
        isHidden: false
      }
    },
    {
      $addFields: {
        engagementScore: {
          $add: [
            { $multiply: [{ $size: '$likes' }, 1] },
            { $multiply: [{ $size: '$comments' }, 2] },
            { $multiply: [{ $size: '$shares' }, 3] }
          ]
        }
      }
    },
    {
      $sort: { engagementScore: -1, createdAt: -1 }
    },
    {
      $limit: limit
    },
    {
      $lookup: {
        from: 'users',
        localField: 'author',
        foreignField: '_id',
        as: 'author'
      }
    },
    {
      $unwind: '$author'
    }
  ]);
};

// Static method to get posts by location
postSchema.statics.getPostsByLocation = function(latitude, longitude, maxDistance = 10000) {
  return this.find({
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: maxDistance
      }
    },
    visibility: 'public',
    isHidden: false
  }).populate('author', 'firstName lastName username avatar isVerified');
};

// Pre-save middleware to extract hashtags
postSchema.pre('save', function(next) {
  if (this.isModified('content')) {
    const hashtags = this.content.match(/#[\w\u00c0-\u024f\u1e00-\u1eff]+/g);
    if (hashtags) {
      this.tags = hashtags.map(tag => tag.slice(1).toLowerCase());
    }
  }
  next();
});

// Transform output
postSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    if (ret.reports && ret.reports.length === 0) {
      delete ret.reports;
    }
    return ret;
  }
});

const Post = mongoose.model('Post', postSchema);

module.exports = Post;
