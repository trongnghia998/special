const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    username: {
        type: String,
        unique: true,
        sparse: true, // Allow null values and still maintain uniqueness
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    avatar: {
        type: String,
        default: null
    },
    bio: {
        type: String,
        default: '',
        maxlength: 500
    },
    dateOfBirth: {
        type: Date
    },
    location: {
        coordinates: {
            latitude: {
                type: Number,
                min: -90,
                max: 90
            },
            longitude: {
                type: Number,
                min: -180,
                max: 180
            }
        },
        accuracy: {
            type: Number,
            min: 0
        },
        altitude: Number,
        altitudeAccuracy: Number,
        heading: Number,
        speed: Number,
        timestamp: Date,
        lastLocationUpdate: {
            type: Date,
            default: Date.now
        }
    },
    locationHistory: [{
        coordinates: {
            latitude: {
                type: Number,
                min: -90,
                max: 90
            },
            longitude: {
                type: Number,
                min: -180,
                max: 180
            }
        },
        accuracy: {
            type: Number,
            min: 0
        },
        altitude: Number,
        altitudeAccuracy: Number,
        heading: Number,
        speed: Number,
        timestamp: Date,
        recordedAt: {
            type: Date,
            default: Date.now
        }
    }],
    website: {
        type: String,
        default: ''
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    // Social fields for compatibility
    followers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    following: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    posts: {
        type: mongoose.Schema.Types.Mixed,
        default: 0,
        get: function(value) {
            // Convert array to number (length) or return number
            if (Array.isArray(value)) {
                return value.length;
            }
            return typeof value === 'number' ? value : 0;
        }
    },
    isOnline: {
        type: Boolean,
        default: false
    },
    lastSeen: {
        type: Date,
        default: Date.now
    },
    privacy: {
        profileVisibility: {
            type: String,
            enum: ['public', 'friends', 'private'],
            default: 'public'
        },
        showEmail: {
            type: Boolean,
            default: false
        },
        showLastSeen: {
            type: Boolean,
            default: true
        }
    },
    resetPasswordToken: String,
    resetPasswordExpires: Date
}, {
    timestamps: true
});

// Indexes for better performance
userSchema.index({ email: 1 });
userSchema.index({ firstName: 1, lastName: 1 });
userSchema.index({ isOnline: 1 });
userSchema.index({ 'location.coordinates': '2dsphere' }); // Geospatial index for location queries

// Pre-save hook to normalize posts field
userSchema.pre('save', function(next) {
    // Convert posts array to number if needed
    if (Array.isArray(this.posts)) {
        this.posts = this.posts.length;
    } else if (typeof this.posts !== 'number') {
        this.posts = 0;
    }
    next();
});

// Virtual for full name
userSchema.virtual('fullName').get(function() {
    return `${this.firstName} ${this.lastName}`;
});

// Transform output
userSchema.set('toJSON', {
    transform: function(doc, ret) {
        delete ret.password;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpires;
        return ret;
    }
});

module.exports = mongoose.model('User', userSchema);
