# 🚀 Dynamic User Profile System - Hướng dẫn sử dụng

## ✨ Tính năng mới
- **Tên người dùng động**: Không còn hard-code "Alex Starr"
- **Auto-detect user**: Tự động phát hiện tên từ hệ thống
- **Customizable profile**: Có thể thay đổi tên, username, email, bio
- **Persistent storage**: Lưu thông tin vào localStorage
- **Multi-page sync**: Đồng bộ trên tất cả các trang

## 🎯 Cách sử dụng

### 1. Truy cập trang cập nhật profile
```
http://localhost:8000/profile-update.html
```

### 2. Chọn một trong các template có sẵn:
- 🚀 **Space Explorer**: Profile khám phá vũ trụ
- 👨‍🚀 **Astronaut**: Profile phi hành gia
- 🔬 **Scientist**: Profile nhà khoa học
- ⚡ **Custom**: Tự động phát hiện từ tên hệ thống

### 3. Hoặc nhập thông tin tùy chỉnh:
- **Tên đầy đủ**: Tên hiển thị chính
- **Username**: @username (tự động tạo nếu để trống)
- **Email**: email@cosmic.net
- **Bio**: Mô tả ngắn về bạn

## 🔧 Hệ thống hoạt động như thế nào

### User Profile Manager (`assets/js/user-profile.js`)
```javascript
// Tự động load khi trang khởi động
window.userProfile = new UserProfile();

// Cập nhật profile
window.updateUserProfile({
    fullName: "Tên mới",
    username: "@newusername"
});

// Lấy thông tin user hiện tại
const user = window.getCurrentUser();
```

### HTML Classes được thêm tự động
- `.user-full-name` + `data-user-name`: Tên đầy đủ
- `.user-username` + `data-user-username`: Username
- `.user-avatar` + `data-user-avatar`: Avatar
- `.user-email` + `data-user-email`: Email

### Auto-detection Logic
1. **Từ Windows path**: Phát hiện từ `C:\Users\[username]\`
2. **Từ browser data**: Thử các nguồn khác
3. **Fallback**: Sử dụng "Cosmic Explorer" mặc định

## 📱 Integration với Messages System

### Chat History Dynamic
- Tin nhắn chào hỏi sử dụng tên thật thay vì "Alex"
- Welcome message hiển thị tên user
- Notification system gọi tên đúng

### Cross-page Synchronization
- Tất cả 6 trang HTML đã được cập nhật
- User profile đồng bộ real-time
- LocalStorage persistence

## 🎨 Customization Examples

### Cập nhật profile bằng JavaScript
```javascript
// Cập nhật cơ bản
updateUserProfile({
    fullName: "Nguyễn Văn A",
    bio: "Yêu thích khám phá vũ trụ"
});

// Cập nhật với avatar custom
updateUserProfile({
    fullName: "Maria Santos",
    username: "@mariasantos",
    email: "maria@cosmic.net",
    avatar: "https://example.com/avatar.jpg"
});
```

### Listen for profile updates
```javascript
window.addEventListener('profileUpdated', (event) => {
    console.log('New profile:', event.detail);
    // Custom logic when profile changes
});
```

## 🔄 Reset & Management

### Reset về mặc định
```javascript
window.userProfile.logout(); // Clear all data
```

### Check login status
```javascript
const isLoggedIn = window.userProfile.isLoggedIn();
```

## 📋 Files được cập nhật

✅ **messages.html** - Main messages page  
✅ **pages/home.html** - Home dashboard  
✅ **pages/profile.html** - User profile page  
✅ **pages/settings.html** - Settings page  
✅ **pages/discovery.html** - Discovery page  
✅ **pages/maps.html** - Maps page  
✅ **assets/js/user-profile.js** - Core system  
✅ **assets/js/messages.js** - Updated integration  
✅ **profile-update.html** - Management interface  

## 🎯 Next Steps

1. **Open profile-update.html** để tùy chỉnh thông tin
2. **Test trên messages.html** để thấy tên động
3. **Navigate các trang khác** để thấy đồng bộ
4. **Inspect localStorage** để thấy data persistence

---
**🌟 Kết quả**: Hệ thống messages giờ hiển thị tên người dùng thực tế thay vì hard-code "Alex Starr"!
