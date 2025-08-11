const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
    try {
        let user = null;
        let userId = null;

        // Try JWT token first
        const token = req.header('Authorization')?.replace('Bearer ', '') || req.cookies?.token;
        
        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                userId = decoded.userId;
            } catch (jwtError) {
                console.log('JWT verification failed:', jwtError.message);
            }
        }
        
        // Try session authentication
        if (!userId && req.session && req.session.userId) {
            userId = req.session.userId;
            console.log('Using session authentication for user:', userId);
        }
        
        // If no authentication method worked
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: 'Không có token xác thực hoặc session'
            });
        }

        // Find user and attach to request
        user = await User.findById(userId).select('-password');
        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'Người dùng không tồn tại'
            });
        }

        req.user = { id: user._id, userId: user._id, ...user.toObject() };
        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        
        res.status(500).json({
            success: false,
            error: 'Lỗi server khi xác thực'
        });
    }
};

module.exports = auth;
