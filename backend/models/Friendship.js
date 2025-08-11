const mongoose = require('mongoose');

// Friendship Schema
const friendshipSchema = new mongoose.Schema({
    requester: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', 
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'declined', 'blocked'],
        default: 'pending'
    },
    requestDate: {
        type: Date,
        default: Date.now
    },
    responseDate: {
        type: Date
    },
    // For blocking functionality
    blockedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    // For close friends feature
    isCloseFriend: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Notification Schema
const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        enum: [
            'friend_request',
            'friend_accepted', 
            'post_like',
            'post_comment',
            'message',
            'mention',
            'system'
        ],
        required: true
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    data: {
        type: mongoose.Schema.Types.Mixed // Flexible data for different notification types
    },
    isRead: {
        type: Boolean,
        default: false
    },
    readAt: {
        type: Date
    },
    actionUrl: {
        type: String // URL to redirect when notification is clicked
    }
}, {
    timestamps: true
});

// Indexes for performance
friendshipSchema.index({ requester: 1, recipient: 1 }, { unique: true });
friendshipSchema.index({ recipient: 1, status: 1 });
friendshipSchema.index({ requester: 1, status: 1 });

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1 });
notificationSchema.index({ recipient: 1, type: 1 });

// Static methods for Friendship
friendshipSchema.statics.sendFriendRequest = async function(requesterId, recipientId) {
    // Check if friendship already exists
    const existingFriendship = await this.findOne({
        $or: [
            { requester: requesterId, recipient: recipientId },
            { requester: recipientId, recipient: requesterId }
        ]
    });

    if (existingFriendship) {
        if (existingFriendship.status === 'pending') {
            throw new Error('Friend request already sent');
        } else if (existingFriendship.status === 'accepted') {
            throw new Error('Already friends');
        } else if (existingFriendship.status === 'blocked') {
            throw new Error('Cannot send friend request');
        }
    }

    // Create new friendship request
    const friendship = new this({
        requester: requesterId,
        recipient: recipientId,
        status: 'pending'
    });

    return await friendship.save();
};

friendshipSchema.statics.acceptFriendRequest = async function(requesterId, recipientId) {
    const friendship = await this.findOne({
        requester: requesterId,
        recipient: recipientId,
        status: 'pending'
    });

    if (!friendship) {
        throw new Error('Friend request not found');
    }

    friendship.status = 'accepted';
    friendship.responseDate = new Date();
    
    return await friendship.save();
};

friendshipSchema.statics.getFriends = async function(userId) {
    const friendships = await this.find({
        $or: [
            { requester: userId, status: 'accepted' },
            { recipient: userId, status: 'accepted' }
        ]
    }).populate('requester recipient', 'firstName lastName avatar email');

    return friendships.map(friendship => {
        return friendship.requester._id.toString() === userId.toString() 
            ? friendship.recipient 
            : friendship.requester;
    });
};

friendshipSchema.statics.getPendingRequests = async function(userId) {
    return await this.find({
        recipient: userId,
        status: 'pending'
    }).populate('requester', 'firstName lastName avatar email');
};

friendshipSchema.statics.areFriends = async function(userId1, userId2) {
    const friendship = await this.findOne({
        $or: [
            { requester: userId1, recipient: userId2, status: 'accepted' },
            { requester: userId2, recipient: userId1, status: 'accepted' }
        ]
    });
    
    return !!friendship;
};

// Static methods for Notification
notificationSchema.statics.createNotification = async function(data) {
    const notification = new this(data);
    return await notification.save();
};

notificationSchema.statics.markAsRead = async function(notificationId, userId) {
    return await this.findOneAndUpdate(
        { _id: notificationId, recipient: userId },
        { isRead: true, readAt: new Date() },
        { new: true }
    );
};

notificationSchema.statics.markAllAsRead = async function(userId) {
    return await this.updateMany(
        { recipient: userId, isRead: false },
        { isRead: true, readAt: new Date() }
    );
};

notificationSchema.statics.getUnreadCount = async function(userId) {
    return await this.countDocuments({ recipient: userId, isRead: false });
};

const Friendship = mongoose.model('Friendship', friendshipSchema);
const Notification = mongoose.model('Notification', notificationSchema);

module.exports = { Friendship, Notification };
