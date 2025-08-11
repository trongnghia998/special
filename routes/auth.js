const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const auth = require('../middleware/auth');
const sendEmail = require('../utils/sendEmail');

const router = express.Router();

// Register validation rules
const registerValidation = [
  body('firstName')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Tên không được để trống'),
  body('lastName')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Họ không được để trống'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Email không hợp lệ'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Mật khẩu phải có ít nhất 6 ký tự'),
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Xác nhận mật khẩu không khớp');
      }
      return true;
    }),
  body('dateOfBirth')
    .optional({ checkFalsy: true })
    .custom((value) => {
      if (!value) return true; // Allow empty values
      // Accept both string and object formats
      if (typeof value === 'string') {
        return new Date(value).toString() !== 'Invalid Date';
      } else if (typeof value === 'object' && value.day && value.month && value.year) {
        const date = new Date(value.year, value.month - 1, value.day);
        return date.toString() !== 'Invalid Date';
      }
      return true;
    })
    .withMessage('Ngày sinh không hợp lệ'),
  body('gender')
    .optional({ checkFalsy: true })
    .custom((value) => {
      if (!value) return true; // Allow empty values
      return ['male', 'female', 'other'].includes(value);
    })
    .withMessage('Giới tính không hợp lệ'),
  body('bio')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Bio không được vượt quá 500 ký tự')
];

// Login validation rules
const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Email không hợp lệ'),
  body('password')
    .notEmpty()
    .withMessage('Mật khẩu là bắt buộc')
];

// @route   POST /api/auth/register
// @desc    Register user
// @access  Public
router.post('/register', registerValidation, async (req, res) => {
  try {
    console.log('📝 Register request received:', {
      body: { ...req.body, password: '[HIDDEN]', confirmPassword: '[HIDDEN]' }
    });

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: errors.array()
      });
    }

    const { firstName, lastName, email, password, dateOfBirth, gender, bio } = req.body;

    // Process dateOfBirth - convert object format to Date if needed
    let processedDateOfBirth = null;
    if (dateOfBirth) {
      if (typeof dateOfBirth === 'string') {
        processedDateOfBirth = new Date(dateOfBirth);
      } else if (typeof dateOfBirth === 'object' && dateOfBirth.day && dateOfBirth.month && dateOfBirth.year) {
        processedDateOfBirth = new Date(dateOfBirth.year, dateOfBirth.month - 1, dateOfBirth.day);
      }
    }

    // Generate unique username from firstName and lastName
    let baseUsername = (firstName + lastName).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // Remove Vietnamese accents
      .replace(/[^a-z0-9]/g, ''); // Remove non-alphanumeric characters
    
    let username = baseUsername;
    let counter = 1;

    // Check if username exists and make it unique
    while (await User.findOne({ username: username.toLowerCase() })) {
      username = `${baseUsername}${counter}`;
      counter++;
    }

    // Check if user already exists with email
    const existingUser = await User.findOne({ email: email });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email đã được sử dụng'
      });
    }

    // Create new user - only include fields that have values
    const userData = {
      firstName,
      lastName,
      username: username.toLowerCase(),
      email,
      password,
      bio: bio || ''
    };

    // Only add dateOfBirth if it's valid
    if (processedDateOfBirth) {
      userData.dateOfBirth = processedDateOfBirth;
    }

    // Only add gender if it's valid  
    if (gender && ['male', 'female', 'other'].includes(gender)) {
      userData.gender = gender;
    }

    const user = new User(userData);

    // Generate email verification token
    const emailToken = crypto.randomBytes(32).toString('hex');
    user.emailVerificationToken = emailToken;

    await user.save();

    // Generate JWT
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    );

    res.status(201).json({
      success: true,
      message: 'Đăng ký thành công',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        email: user.email,
        avatar: user.avatar
      }
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', loginValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Thông tin đăng nhập không chính xác'
      });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Thông tin đăng nhập không chính xác'
      });
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    );

    res.json({
      success: true,
      message: 'Đăng nhập thành công',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        email: user.email,
        avatar: user.avatar
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({
      success: true,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        bio: user.bio,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Forgot password
// @access  Public
router.post('/forgot-password', [
  body('email').isEmail().withMessage('Email không hợp lệ')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Email không hợp lệ'
      });
    }

    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản với email này'
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

    await user.save({ validateBeforeSave: false });

    // Send email (you would implement actual email sending here)
    // For now, just return success
    res.json({
      success: true,
      message: 'Email khôi phục mật khẩu đã được gửi',
      resetToken // In production, don't return this
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

// @route   POST /api/auth/reset-password
// @desc    Reset password
// @access  Public
router.post('/reset-password', [
  body('token').notEmpty().withMessage('Token là bắt buộc'),
  body('password').isLength({ min: 6 }).withMessage('Mật khẩu phải có ít nhất 6 ký tự')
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

    const { token, password } = req.body;

    // Get hashed token
    const passwordResetToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      passwordResetToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Token không hợp lệ hoặc đã hết hạn'
      });
    }

    // Set new password
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    res.json({
      success: true,
      message: 'Mật khẩu đã được đặt lại thành công'
    });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
});

module.exports = router;
