const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.header('Authorization');

    // Check if no token
    if (!token || !token.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Không có token, truy cập bị từ chối'
      });
    }

    // Extract token from Bearer string
    const actualToken = token.slice(7); // Remove 'Bearer ' from beginning

    try {
      // Verify token
      const decoded = jwt.verify(actualToken, process.env.JWT_SECRET);
      
      // Get user ID from token (check both userId and user.id formats)
      const userId = decoded.userId || decoded.user?.id;
      
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Token không hợp lệ, không tìm thấy user ID'
        });
      }
      
      // Get user from token
      const user = await User.findById(userId).select('-password');
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Token không hợp lệ, người dùng không tồn tại'
        });
      }

      // Check if account is locked
      if (user.isLocked) {
        return res.status(423).json({
          success: false,
          message: 'Tài khoản đã bị khóa'
        });
      }

      // Add user to request object
      req.user = { id: user._id };
      next();

    } catch (tokenError) {
      console.error('Token verification error:', tokenError);
      return res.status(401).json({
        success: false,
        message: 'Token không hợp lệ'
      });
    }

  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ'
    });
  }
};

module.exports = auth;
