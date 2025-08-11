# Cosmic Social Network

Ứng dụng mạng xã hội hiện đại được xây dựng với Node.js, Express và MongoDB.

## Tính năng chính

- 🔐 Xác thực người dùng (Đăng ký, Đăng nhập, Quên mật khẩu)
- 👤 Quản lý hồ sơ người dùng
- 📝 Tạo, chỉnh sửa, xóa bài viết
- ❤️ Thích và bình luận bài viết
- 👥 Theo dõi người dùng khác
- 💬 Tin nhắn real-time với Socket.IO
- 🔍 Tìm kiếm người dùng và bài viết
- 📤 Upload ảnh và video
- 🌟 Gợi ý kết bạn
- 📱 Responsive design

## Công nghệ sử dụng

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM cho MongoDB
- **JWT** - Authentication
- **Socket.IO** - Real-time communication
- **Multer** - File upload
- **Bcrypt** - Password hashing

### Frontend
- **HTML5** - Markup
- **CSS3** - Styling
- **JavaScript** - Functionality
- **Tailwind CSS** - CSS framework
- **Three.js** - 3D backgrounds
- **React** (cho một số components) - UI library

## Cài đặt và chạy

### Yêu cầu hệ thống
- Node.js (v16 hoặc mới hơn)
- MongoDB (local hoặc MongoDB Atlas)
- Git

### Bước 1: Clone repository
```bash
git clone <your-repo-url>
cd special4
```

### Bước 2: Cài đặt dependencies
```bash
npm install
```

### Bước 3: Cấu hình biến môi trường
Sao chép file `.env` và cập nhật các giá trị:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/cosmic-social-network
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
```

### Bước 4: Khởi động MongoDB
Đảm bảo MongoDB đang chạy trên hệ thống của bạn.

### Bước 5: Chạy ứng dụng
```bash
# Development mode với nodemon
npm run dev

# Production mode
npm start
```

Ứng dụng sẽ chạy tại `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Đăng ký tài khoản
- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/logout` - Đăng xuất
- `POST /api/auth/forgot-password` - Quên mật khẩu
- `POST /api/auth/reset-password` - Đặt lại mật khẩu
- `GET /api/auth/me` - Lấy thông tin người dùng hiện tại

### Users
- `GET /api/users/profile/:userId` - Lấy hồ sơ người dùng
- `PUT /api/users/profile` - Cập nhật hồ sơ
- `POST /api/users/follow/:userId` - Theo dõi/Bỏ theo dõi
- `GET /api/users/search` - Tìm kiếm người dùng
- `GET /api/users/suggestions` - Gợi ý kết bạn

### Posts
- `POST /api/posts` - Tạo bài viết mới
- `GET /api/posts/feed` - Lấy bảng tin
- `GET /api/posts/trending` - Bài viết xu hướng
- `GET /api/posts/:postId` - Lấy bài viết cụ thể
- `PUT /api/posts/:postId` - Cập nhật bài viết
- `DELETE /api/posts/:postId` - Xóa bài viết
- `POST /api/posts/:postId/like` - Thích/Bỏ thích
- `POST /api/posts/:postId/comment` - Bình luận

### Messages
- `GET /api/messages/conversations` - Danh sách cuộc trò chuyện
- `GET /api/messages/conversation/:userId` - Tin nhắn với người dùng cụ thể
- `POST /api/messages` - Gửi tin nhắn
- `PUT /api/messages/:messageId` - Chỉnh sửa tin nhắn
- `DELETE /api/messages/:messageId` - Xóa tin nhắn

### Upload
- `POST /api/upload/image` - Upload ảnh
- `POST /api/upload/video` - Upload video
- `POST /api/upload/avatar` - Upload avatar
- `POST /api/upload/cover-photo` - Upload ảnh bìa

## Cấu trúc thư mục

```
special4/
├── models/              # Database models
│   ├── User.js
│   ├── Post.js
│   └── Message.js
├── routes/              # API routes
│   ├── auth.js
│   ├── users.js
│   ├── posts.js
│   ├── messages.js
│   └── upload.js
├── middleware/          # Custom middleware
│   └── auth.js
├── utils/               # Utility functions
│   └── sendEmail.js
├── *.html               # Frontend pages
├── *.css                # Stylesheets
├── *.js                 # Frontend JavaScript
├── server.js            # Main server file
├── package.json         # Dependencies
└── .env                 # Environment variables
```

## Bảo mật

- JWT tokens cho authentication
- Password hashing với bcrypt
- Rate limiting
- Helmet.js cho security headers
- Input validation với express-validator
- Account lockout sau nhiều lần đăng nhập sai

## Tính năng Real-time

Ứng dụng sử dụng Socket.IO để cung cấp:
- Tin nhắn real-time
- Thông báo online/offline
- Typing indicators
- Live notifications

## Đóng góp

1. Fork repository
2. Tạo feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Tạo Pull Request

## License

Dự án này được phân phối dưới MIT License. Xem file `LICENSE` để biết thêm thông tin.

## Liên hệ

- Email: support@cosmic-social.com
- Website: https://cosmic-social.com

---

Được phát triển với ❤️ bởi Cosmic Team
