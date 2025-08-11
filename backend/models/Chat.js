const mongoose = require('mongoose');

// Chat Room Schema
const chatRoomSchema = new mongoose.Schema({
    name: {
        type: String,
        default: 'Direct Message'
    },
    type: {
        type: String,
        enum: ['direct', 'group'],
        default: 'direct'
    },
    participants: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        role: {
            type: String,
            enum: ['member', 'admin'],
            default: 'member'
        },
        joinedAt: {
            type: Date,
            default: Date.now
        }
    }],
    lastMessage: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message'
    },
    lastActivity: {
        type: Date,
        default: Date.now
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Message Schema  
const messageSchema = new mongoose.Schema({
    chatRoom: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ChatRoom',
        required: true
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    content: {
        type: String,
        required: true,
        maxlength: 2000
    },
    messageType: {
        type: String,
        enum: ['text', 'image', 'file', 'emoji', 'system'],
        default: 'text'
    },
    attachments: [{
        type: {
            type: String,
            enum: ['image', 'file', 'video']
        },
        url: String,
        filename: String,
        size: Number
    }],
    readBy: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        readAt: {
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
        }
    }],
    editedAt: Date,
    deletedAt: Date,
    isDeleted: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Indexes for performance
chatRoomSchema.index({ participants: 1 });
chatRoomSchema.index({ lastActivity: -1 });

messageSchema.index({ chatRoom: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });

// Virtual fields
messageSchema.virtual('isRead').get(function() {
    return this.readBy && this.readBy.length > 0;
});

// Methods
chatRoomSchema.methods.addParticipant = function(userId, role = 'member') {
    const existingParticipant = this.participants.find(p => p.user.toString() === userId.toString());
    if (!existingParticipant) {
        this.participants.push({ user: userId, role });
        return this.save();
    }
    return this;
};

chatRoomSchema.methods.removeParticipant = function(userId) {
    this.participants = this.participants.filter(p => p.user.toString() !== userId.toString());
    return this.save();
};

chatRoomSchema.methods.isParticipant = function(userId) {
    return this.participants.some(p => p.user.toString() === userId.toString());
};

messageSchema.methods.markAsRead = function(userId) {
    const alreadyRead = this.readBy.find(r => r.user.toString() === userId.toString());
    if (!alreadyRead) {
        this.readBy.push({ user: userId });
        return this.save();
    }
    return this;
};

messageSchema.methods.addReaction = function(userId, emoji) {
    const existingReaction = this.reactions.find(r => r.user.toString() === userId.toString());
    if (existingReaction) {
        existingReaction.emoji = emoji;
    } else {
        this.reactions.push({ user: userId, emoji });
    }
    return this.save();
};

messageSchema.methods.removeReaction = function(userId) {
    this.reactions = this.reactions.filter(r => r.user.toString() !== userId.toString());
    return this.save();
};

const ChatRoom = mongoose.model('ChatRoom', chatRoomSchema);
const Message = mongoose.model('Message', messageSchema);

module.exports = { ChatRoom, Message };
