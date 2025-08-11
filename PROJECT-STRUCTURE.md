# 🚀 Cosmic Social Network - Project Structure

## 📁 Cấu Trúc Thư Mục Mới

```
📦 special4/
├── 📁 assets/                    # Tài nguyên tĩnh
│   ├── 📁 css/                   # CSS files
│   │   ├── calls.css
│   │   ├── discovery.css
│   │   ├── forgot-password.css
│   │   ├── friend-profile.css
│   │   ├── home.css
│   │   ├── login.css
│   │   ├── maps.css
│   │   ├── messages.css
│   │   ├── profile.css
│   │   ├── register.css
│   │   ├── reset-password.css
│   │   └── settings.css
│   │
│   └── 📁 js/                    # JavaScript files
│       ├── api.js                # API client
│       ├── calls.js
│       ├── discovery.js
│       ├── forgot-password.js
│       ├── friend-profile.js
│       ├── home.js
│       ├── login.js
│       ├── maps.js
│       ├── messages.js
│       ├── profile.js
│       ├── register.js
│       ├── reset-password.js
│       └── settings.js
│
├── 📁 pages/                     # HTML files
│   ├── calls.html
│   ├── discovery.html
│   ├── forgot-password.html
│   ├── friend-profile.html
│   ├── home.html
│   ├── login.html
│   ├── maps.html
│   ├── messages.html
│   ├── profile.html
│   ├── register.html
│   ├── reset-password.html
│   └── settings.html
│
├── 📁 models/                    # Database models
│   ├── Message.js
│   ├── Post.js
│   └── User.js
│
├── 📁 routes/                    # API routes
│   ├── auth.js
│   ├── messages.js
│   ├── posts.js
│   ├── upload.js
│   └── users.js
│
├── 📁 middleware/                # Express middleware
│   └── auth.js
│
├── 📁 utils/                     # Utility functions
│   └── email.js
│
├── 📄 server.js                  # Main server file
├── 📄 package.json              # Dependencies
├── 📄 .env                      # Environment variables
└── 📄 README.md                 # Project documentation
```

## 🎯 Lợi Ích Của Cấu Trúc Mới

### ✅ **Tổ Chức Tốt Hơn**
- Tách biệt rõ ràng frontend và backend
- Dễ dàng tìm kiếm và bảo trì file
- Cấu trúc project professional

### 🔧 **Dễ Bảo Trì**
- CSS được nhóm lại trong `/assets/css/`
- JavaScript được nhóm lại trong `/assets/js/`
- HTML được nhóm lại trong `/pages/`

### 🚀 **Hiệu Suất**
- Static files được phục vụ từ các thư mục riêng biệt
- Caching tốt hơn
- CDN-ready structure

### 📱 **Scalable**
- Dễ dàng thêm pages/components mới
- Cấu trúc MVC rõ ràng
- Tách biệt concerns

## 🛠 Server Configuration

Server đã được cấu hình để phục vụ static files từ:

```javascript
// Static file serving
app.use('/assets', express.static(path.join(__dirname, 'assets')));
app.use(express.static(path.join(__dirname, 'pages')));
app.use(express.static(path.join(__dirname, 'assets')));
```

## 🎨 Asset Path Updates

Tất cả file HTML đã được cập nhật sử dụng đường dẫn mới:

```html
<!-- CSS -->
<link rel="stylesheet" href="/assets/css/[filename].css">

<!-- JavaScript -->
<script src="/assets/js/[filename].js"></script>
<script src="/assets/js/api.js"></script>
```

## 🌐 URL Routes

| Route | File Path | Description |
|-------|-----------|-------------|
| `/` | `/pages/login.html` | Login page |
| `/register` | `/pages/register.html` | Registration page |
| `/home` | `/pages/home.html` | Home dashboard |
| `/profile` | `/pages/profile.html` | User profile |
| `/messages` | `/pages/messages.html` | Messaging |
| `/discovery` | `/pages/discovery.html` | Content discovery |
| `/settings` | `/pages/settings.html` | User settings |
| `/calls` | `/pages/calls.html` | Video calls |
| `/maps` | `/pages/maps.html` | Location features |
| `/friend-profile` | `/pages/friend-profile.html` | Friend profiles |

## 🚀 Getting Started

1. **Start Server:**
   ```bash
   node server.js
   ```

2. **Access Application:**
   ```
   http://localhost:3000
   ```

3. **Development:**
   - Edit HTML files in `/pages/`
   - Edit CSS files in `/assets/css/`
   - Edit JS files in `/assets/js/`

## 🔥 Features

- ✅ **3D Background Effects** (Three.js)
- ✅ **JWT Authentication**
- ✅ **Real-time Messaging** (Socket.IO)
- ✅ **MongoDB Integration**
- ✅ **Responsive Design**
- ✅ **Form Validation**
- ✅ **File Upload**
- ✅ **Social Features**

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | User registration |
| POST | `/api/auth/login` | User login |
| GET | `/api/users/profile` | Get user profile |
| POST | `/api/posts/create` | Create new post |
| GET | `/api/messages/` | Get messages |
| POST | `/api/upload/` | File upload |

---

**🎉 Project successfully organized with clean, maintainable structure!**
