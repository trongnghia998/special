const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const validator = require('validator');
const session = require('express-session');
const MongoStore = require('connect-mongo');
require('dotenv').config();

// Create Socket.io
const { createServer } = require('http');
const { Server } = require('socket.io');

const app = express();
const server = createServer(app);

// Socket.io setup
const io = new Server(server, {
    cors: {
        origin: ["http://localhost:8000", "http://127.0.0.1:8000", "http://localhost:3000"],
        methods: ["GET", "POST"],
        credentials: true
    }
});

// Socket.io connection handling
require('./socket/socketHandler')(io);

// Middleware
app.use(cors({
  origin: ['http://localhost:8000', 'http://localhost:3000', 'http://127.0.0.1:8000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json());

// MongoDB Atlas Connection URI and JWT Secret
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://your-username:your-password@your-cluster.mongodb.net/cosmic-social?retryWrites=true&w=majority';
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-change-in-production';

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-session-secret-key',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: MONGODB_URI,
    collectionName: 'sessions'
  }),
  cookie: {
    secure: false, // Set to true in production with HTTPS
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  }
}));

// MongoDB Connection
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
  socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
})
.then(() => {
  console.log('🔗 MongoDB connected successfully');
  console.log('✅ Kết nối MongoDB thành công:', mongoose.connection.host);
})
.catch((error) => {
  console.error('❌ MongoDB Atlas connection error:', error);
  process.exit(1); // Exit if MongoDB connection fails
});

// Handle MongoDB connection events
mongoose.connection.on('disconnected', () => {
  console.log('⚠️ MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄 MongoDB reconnected');
});

// Handle application termination
process.on('SIGINT', async () => {
  console.log('\n📴 Gracefully shutting down...');
  await mongoose.connection.close();
  console.log('📴 MongoDB connection closed through app termination');
  process.exit(0);
});

// Import User model instead of defining it here
const User = require('./models/User');

// Auth middleware (supports both JWT and session)
const authenticateToken = async (req, res, next) => {
  try {
    // First try session-based auth (check if there's a session)
    if (req.session && req.session.user) {
      console.log('🔐 Session auth - User found:', req.session.user.email);
      const user = await User.findById(req.session.user.userId).select('-password');
      if (user) {
        req.user = { userId: user._id, ...user.toObject() };
        return next();
      }
    }

    // Then try JWT token auth
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, message: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (err) {
        return res.status(403).json({ success: false, message: 'Invalid or expired token' });
      }
      req.user = user;
      next();
    });

  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ success: false, message: 'Authentication error' });
  }
};

// Routes

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { firstName, lastName, username, email, password } = req.body;

    // Validation
    if (!firstName || !lastName || !username || !email || !password) {
      return res.status(400).json({ success: false, message: 'Tất cả các trường đều bắt buộc' });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: 'Email không hợp lệ' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 6 ký tự' });
    }

    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email hoặc tên người dùng đã tồn tại' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      firstName,
      lastName,
      username,
      email,
      password: hashedPassword,
      avatar: `https://robohash.org/${username}-default?set=set1&size=96x96`
    });

    await user.save();

    // Generate token
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });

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
        avatar: user.avatar,
        bio: user.bio,
        location: user.location,
        isVerified: user.isVerified,
        followers: user.followers.length,
        following: user.following.length,
        posts: user.posts,
        joinDate: user.joinDate
      }
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email và mật khẩu không được để trống' });
    }

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ success: false, message: 'Email hoặc mật khẩu không đúng' });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ success: false, message: 'Email hoặc mật khẩu không đúng' });
    }

    // Generate token
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });

    // Create session
    req.session.user = {
      userId: user._id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName
    };

    res.json({
      success: true,
      message: 'Đăng nhập thành công',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username || user.email.split('@')[0],
        email: user.email,
        avatar: user.avatar,
        bio: user.bio,
        location: user.location,
        isVerified: user.isVerified,
        followers: (user.followers || []).length,
        following: (user.following || []).length,
        posts: user.posts || 0,
        joinDate: user.joinDate || user.createdAt
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// Get current user
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Người dùng không tồn tại' });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username || user.email.split('@')[0],
        email: user.email,
        avatar: user.avatar,
        bio: user.bio,
        location: user.location,
        isVerified: user.isVerified,
        followers: (user.followers || []).length,
        following: (user.following || []).length,
        posts: user.posts || 0,
        joinDate: user.joinDate || user.createdAt
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// Import and use posts routes
const postsRouter = require('./routes/posts');
app.use('/api/posts', postsRouter);

// Import and use chat routes
const chatRouter = require('./routes/chat');
app.use('/api/chat', chatRouter);

// Import and use friends routes
const friendsRouter = require('./routes/friends');
app.use('/api/friends', friendsRouter);

// Import and use maps routes
const mapsRouter = require('./routes/maps');
app.use('/api/maps', mapsRouter);

// Avatar management routes
app.get('/api/users/avatar-options', authenticateToken, async (req, res) => {
  try {
    // Generate different avatar styles
    const user = await User.findById(req.user.userId).select('firstName lastName');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const initials = `${user.firstName[0]}${user.lastName[0]}`;
    const styles = [
      { name: 'Robot', style: 'robot', set: 'set1' },
      { name: 'Quái vật', style: 'monster', set: 'set2' },
      { name: 'Robot màu', style: 'robotcolor', set: 'set3' },
      { name: 'Mèo', style: 'cat', set: 'set4' },
      { name: 'Người', style: 'human', set: 'any' },
      { name: 'Đầu lâu', style: 'disembodied', set: 'set5' }
    ];

    const userId = req.user.userId;
    const previewSet = styles.map(style => ({
      name: style.name,
      style: style.style,
      url: `https://robohash.org/${userId}-${style.style}?set=${style.set}&size=96x96`
    }));

    res.json({
      success: true,
      previewSet
    });
  } catch (error) {
    console.error('Avatar options error:', error);
    res.status(500).json({ success: false, message: 'Lỗi khi tải tùy chọn avatar' });
  }
});

app.post('/api/users/generate-new-avatar', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Generate a random avatar
    const avatarSets = [
      { set: 'set1', name: 'robot' },
      { set: 'set2', name: 'monster' }, 
      { set: 'set3', name: 'robotcolor' },
      { set: 'set4', name: 'cat' },
      { set: 'any', name: 'human' },
      { set: 'set5', name: 'disembodied' }
    ];
    const randomSet = avatarSets[Math.floor(Math.random() * avatarSets.length)];
    const randomSeed = Math.random().toString(36).substring(7);
    
    const newAvatar = `https://robohash.org/${req.user.userId}-${randomSeed}?set=${randomSet.set}&size=96x96`;
    
    // Update user avatar
    user.avatar = newAvatar;
    await user.save();

    res.json({
      success: true,
      message: 'Avatar được tạo thành công',
      avatar: newAvatar
    });
  } catch (error) {
    console.error('Generate avatar error:', error);
    res.status(500).json({ success: false, message: 'Lỗi khi tạo avatar mới' });
  }
});

app.put('/api/users/avatar-style', authenticateToken, async (req, res) => {
  try {
    const { style } = req.body;
    if (!style) {
      return res.status(400).json({ success: false, message: 'Style is required' });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const styleConfig = {
      robot: { set: 'set1' },
      monster: { set: 'set2' },
      robotcolor: { set: 'set3' },
      cat: { set: 'set4' },
      human: { set: 'any' },
      disembodied: { set: 'set5' }
    };

    const config = styleConfig[style] || styleConfig.robot;
    
    const newAvatar = `https://robohash.org/${req.user.userId}-${style}?set=${config.set}&size=96x96`;
    
    // Update user avatar
    user.avatar = newAvatar;
    await user.save();

    res.json({
      success: true,
      message: 'Avatar được cập nhật thành công',
      avatar: newAvatar
    });
  } catch (error) {
    console.error('Update avatar style error:', error);
    res.status(500).json({ success: false, message: 'Lỗi khi cập nhật avatar' });
  }
});

app.post('/api/users/custom-avatar', authenticateToken, async (req, res) => {
  try {
    const { avatarUrl } = req.body;
    if (!avatarUrl) {
      return res.status(400).json({ success: false, message: 'Avatar URL is required' });
    }

    // Basic URL validation
    if (!avatarUrl.startsWith('http://') && !avatarUrl.startsWith('https://')) {
      return res.status(400).json({ success: false, message: 'Invalid URL format' });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Update user avatar
    user.avatar = avatarUrl;
    await user.save();

    res.json({
      success: true,
      message: 'Avatar tùy chỉnh được cập nhật thành công',
      avatar: avatarUrl
    });
  } catch (error) {
    console.error('Custom avatar error:', error);
    res.status(500).json({ success: false, message: 'Lỗi khi cập nhật avatar tùy chỉnh' });
  }
});

// Get user suggestions for friend discovery
app.get('/api/users/suggestions', authenticateToken, async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const currentUser = await User.findById(req.user.userId).select('friends');
    
    if (!currentUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Get list of current friends
    const friendIds = currentUser.friends || [];
    
    // Find users who are not friends with current user
    const suggestions = await User.find({
      _id: { 
        $ne: req.user.userId, // Exclude current user
        $nin: friendIds // Exclude current friends
      }
    })
    .select('firstName lastName username avatar bio createdAt')
    .sort({ createdAt: -1 }) // Newest users first
    .limit(parseInt(limit));

    // Transform the data for frontend
    const formattedSuggestions = suggestions.map(user => ({
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: `${user.firstName} ${user.lastName}`,
      username: user.username,
      avatar: user.avatar,
      bio: user.bio || '',
      joinedDate: user.createdAt
    }));

    res.json({
      success: true,
      suggestions: formattedSuggestions,
      totalFound: formattedSuggestions.length
    });
  } catch (error) {
    console.error('User suggestions error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Lỗi khi tải gợi ý kết bạn',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Cosmic Social API is running!',
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

const PORT = process.env.PORT || 3000;

// Use server.listen instead of app.listen for Socket.io
server.listen(PORT, () => {
    console.log(`🚀 Server đang chạy trên port ${PORT}`);
    console.log(`🌐 Truy cập: http://localhost:${PORT}`);
    console.log(`🔌 Socket.io enabled for real-time features`);
});
