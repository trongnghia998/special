const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: [true, 'Nội dung tin nhắn là bắt buộc'],
    maxlength: [1000, 'Tin nhắn không được vượt quá 1000 ký tự']
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'video', 'file', 'voice', 'location'],
    default: 'text'
  },
  media: {
    url: String,
    publicId: String,
    fileName: String,
    fileSize: Number,
    mimeType: String
  },
  location: {
    name: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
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
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  reactions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    emoji: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date
  },
  deletedFor: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  timestamps: true
});

// Indexes for better performance
messageSchema.index({ sender: 1, recipient: 1, createdAt: -1 });
messageSchema.index({ recipient: 1, isRead: 1 });
messageSchema.index({ createdAt: -1 });

// Virtual for conversation participants
messageSchema.virtual('participants').get(function() {
  return [this.sender, this.recipient];
});

// Method to mark message as read
messageSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

// Method to add reaction
messageSchema.methods.addReaction = function(userId, emoji) {
  const existingReaction = this.reactions.find(
    reaction => reaction.user.toString() === userId.toString()
  );

  if (existingReaction) {
    if (existingReaction.emoji === emoji) {
      // Remove reaction if same emoji
      this.reactions = this.reactions.filter(
        reaction => reaction.user.toString() !== userId.toString()
      );
      return { removed: true, emoji };
    } else {
      // Update reaction
      existingReaction.emoji = emoji;
      existingReaction.createdAt = new Date();
      return { updated: true, emoji };
    }
  } else {
    // Add new reaction
    this.reactions.push({ user: userId, emoji });
    return { added: true, emoji };
  }
};

// Method to soft delete message
messageSchema.methods.softDelete = function(userId, deleteFor = 'self') {
  if (deleteFor === 'everyone') {
    this.isDeleted = true;
    this.deletedAt = new Date();
  } else {
    if (!this.deletedFor.includes(userId)) {
      this.deletedFor.push(userId);
    }
  }
  return this.save();
};

// Static method to get conversation between two users
messageSchema.statics.getConversation = function(userId1, userId2, page = 1, limit = 50) {
  const skip = (page - 1) * limit;

  return this.find({
    $or: [
      { sender: userId1, recipient: userId2 },
      { sender: userId2, recipient: userId1 }
    ],
    $and: [
      {
        $or: [
          { isDeleted: false },
          { deletedFor: { $nin: [userId1, userId2] } }
        ]
      }
    ]
  })
  .sort({ createdAt: -1 })
  .skip(skip)
  .limit(limit)
  .populate('sender', 'firstName lastName username avatar isOnline lastSeen')
  .populate('recipient', 'firstName lastName username avatar isOnline lastSeen')
  .populate('replyTo');
};

// Static method to get user's conversations list
messageSchema.statics.getUserConversations = function(userId, page = 1, limit = 20) {
  const skip = (page - 1) * limit;

  return this.aggregate([
    {
      $match: {
        $or: [
          { sender: mongoose.Types.ObjectId(userId) },
          { recipient: mongoose.Types.ObjectId(userId) }
        ],
        $and: [
          {
            $or: [
              { isDeleted: false },
              { deletedFor: { $ne: mongoose.Types.ObjectId(userId) } }
            ]
          }
        ]
      }
    },
    {
      $addFields: {
        otherParticipant: {
          $cond: [
            { $eq: ['$sender', mongoose.Types.ObjectId(userId)] },
            '$recipient',
            '$sender'
          ]
        }
      }
    },
    {
      $sort: { createdAt: -1 }
    },
    {
      $group: {
        _id: '$otherParticipant',
        lastMessage: { $first: '$$ROOT' },
        unreadCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$recipient', mongoose.Types.ObjectId(userId)] },
                  { $eq: ['$isRead', false] }
                ]
              },
              1,
              0
            ]
          }
        }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'participant'
      }
    },
    {
      $unwind: '$participant'
    },
    {
      $sort: { 'lastMessage.createdAt': -1 }
    },
    {
      $skip: skip
    },
    {
      $limit: limit
    }
  ]);
};

// Static method to count unread messages for user
messageSchema.statics.getUnreadCount = function(userId) {
  return this.countDocuments({
    recipient: userId,
    isRead: false,
    isDeleted: false,
    deletedFor: { $ne: userId }
  });
};

// Static method to mark all messages in conversation as read
messageSchema.statics.markConversationAsRead = function(userId, otherUserId) {
  return this.updateMany({
    sender: otherUserId,
    recipient: userId,
    isRead: false
  }, {
    isRead: true,
    readAt: new Date()
  });
};

// Transform output
messageSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret, options) {
    // Don't show message content if deleted for this user
    if (options.userId && ret.deletedFor && ret.deletedFor.includes(options.userId)) {
      ret.content = 'Tin nhắn đã bị xóa';
      delete ret.media;
    }
    
    if (ret.isDeleted) {
      ret.content = 'Tin nhắn đã bị xóa';
      delete ret.media;
    }

    return ret;
  }
});

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;
