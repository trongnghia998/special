const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const AvatarGenerator = require('../utils/avatarGenerator');

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'Họ là bắt buộc'],
    trim: true,
    maxlength: [50, 'Họ không được vượt quá 50 ký tự']
  },
  lastName: {
    type: String,
    required: [true, 'Tên là bắt buộc'],
    trim: true,
    maxlength: [50, 'Tên không được vượt quá 50 ký tự']
  },
  username: {
    type: String,
    required: [true, 'Tên người dùng là bắt buộc'],
    unique: true,
    trim: true,
    lowercase: true,
    minlength: [3, 'Tên người dùng phải có ít nhất 3 ký tự'],
    maxlength: [30, 'Tên người dùng không được vượt quá 30 ký tự'],
    match: [/^[a-zA-Z0-9_]+$/, 'Tên người dùng chỉ được chứa chữ cái, số và dấu gạch dưới']
  },
  email: {
    type: String,
    required: [true, 'Email là bắt buộc'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email không hợp lệ']
  },
  password: {
    type: String,
    required: [true, 'Mật khẩu là bắt buộc'],
    minlength: [6, 'Mật khẩu phải có ít nhất 6 ký tự'],
    select: false
  },
  dateOfBirth: {
    type: Date,
    validate: {
      validator: function(date) {
        // Allow null/undefined dates
        if (!date) return true;
        
        // Check if age is between 13 and 120 years
        const today = new Date();
        const age = today.getFullYear() - date.getFullYear();
        return age >= 13 && age <= 120;
      },
      message: 'Tuổi phải từ 13 đến 120'
    }
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    default: 'other'
  },
  avatar: {
    type: String,
    default: function() {
      // Sẽ được set trong pre-save middleware
      return null;
    }
  },
  coverPhoto: {
    type: String,
    default: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=2072&auto=format&fit=crop'
  },
  bio: {
    type: String,
    maxlength: [500, 'Tiểu sử không được vượt quá 500 ký tự'],
    default: ''
  },
  location: {
    type: String,
    maxlength: [100, 'Địa điểm không được vượt quá 100 ký tự'],
    default: ''
  },
  mapLocation: {
    latitude: {
      type: Number,
      min: [-90, 'Latitude phải từ -90 đến 90'],
      max: [90, 'Latitude phải từ -90 đến 90']
    },
    longitude: {
      type: Number,
      min: [-180, 'Longitude phải từ -180 đến 180'],
      max: [180, 'Longitude phải từ -180 đến 180']
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  website: {
    type: String,
    maxlength: [200, 'Website không được vượt quá 200 ký tự'],
    default: ''
  },
  followers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  following: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  posts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }],
  isVerified: {
    type: Boolean,
    default: false
  },
  isPrivate: {
    type: Boolean,
    default: false
  },
  isOnline: {
    type: Boolean,
    default: false
  },
  lastSeen: {
    type: Date,
    default: Date.now
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  passwordResetToken: String,
  passwordResetExpires: Date,
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: Date
}, {
  timestamps: true
});

// Indexes for better performance
userSchema.index({ email: 1 });
userSchema.index({ username: 1 });
userSchema.index({ firstName: 1, lastName: 1 });

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for follower count
userSchema.virtual('followerCount').get(function() {
  return this.followers ? this.followers.length : 0;
});

// Virtual for following count
userSchema.virtual('followingCount').get(function() {
  return this.following ? this.following.length : 0;
});

// Virtual for post count
userSchema.virtual('postCount').get(function() {
  return this.posts.length;
});

// Pre-save middleware to hash password and generate avatar
userSchema.pre('save', async function(next) {
  // Hash password if modified
  if (this.isModified('password')) {
    try {
      const salt = await bcrypt.genSalt(12);
      this.password = await bcrypt.hash(this.password, salt);
    } catch (error) {
      return next(error);
    }
  }
  
  // Generate/update default avatar if name changed or no avatar set
  if ((this.isModified('firstName') || this.isModified('lastName') || !this.avatar) && this.firstName && this.lastName) {
    // Only generate new avatar if current avatar is a generated one (not custom URL)
    const isGeneratedAvatar = !this.avatar || 
      this.avatar.includes('placehold.co') || 
      this.avatar.includes('ui-avatars.com') || 
      this.avatar.includes('dicebear.com') ||
      this.avatar.includes('robohash.org') ||
      this.avatar.includes('gravatar.com') ||
      this.avatar.includes('multiavatar.com');
      
    if (isGeneratedAvatar || !this.avatar) {
      this.avatar = AvatarGenerator.getDefaultAvatar(
        this.firstName, 
        this.lastName, 
        this._id || new mongoose.Types.ObjectId()
      );
    }
  }
  
  next();
});

// Method to check password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to generate avatar options
userSchema.methods.generateAvatarOptions = function() {
  return AvatarGenerator.generateAvatarOptions(
    this.firstName,
    this.lastName,
    this._id
  );
};

// Method to update avatar to specific style
userSchema.methods.setAvatarStyle = function(style = 'ui-avatars') {
  this.avatar = AvatarGenerator.generateAvatarUrl(
    this.firstName,
    this.lastName,
    this._id,
    style
  );
  return this.avatar;
};

// Method to get fallback avatar
userSchema.methods.getFallbackAvatar = function() {
  return AvatarGenerator.getFallbackAvatar(
    this.firstName || 'User',
    this.lastName || '',
    this._id
  );
};

// Method to increment login attempts
userSchema.methods.incLoginAttempts = function() {
  // If we have a previous lock that has expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 }
    });
  }
  
  const updates = { $inc: { loginAttempts: 1 } };
  
  // If we get to 5 attempts and it's not locked yet, then lock the account
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 }; // Lock for 2 hours
  }
  
  return this.updateOne(updates);
};

// Virtual for account lock status
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Static method to get user stats
userSchema.statics.getUserStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: null,
        totalUsers: { $sum: 1 },
        verifiedUsers: { $sum: { $cond: ['$isVerified', 1, 0] } },
        activeUsers: { $sum: { $cond: ['$isOnline', 1, 0] } }
      }
    }
  ]);
};

// Transform output
userSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.password;
    delete ret.emailVerificationToken;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    delete ret.loginAttempts;
    delete ret.lockUntil;
    return ret;
  }
});

const User = mongoose.model('User', userSchema);

module.exports = User;
