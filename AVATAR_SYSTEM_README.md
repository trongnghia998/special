# Hệ thống Avatar Mặc định - Cosmic Social

## 🎨 Tổng quan

Hệ thống Avatar mặc định cho phép người dùng:
- Tự động tạo avatar dựa trên tên
- Chọn từ nhiều kiểu avatar khác nhau
- Sử dụng URL tùy chỉnh
- Quản lý avatar thông qua giao diện web

## ⚙️ Cài đặt

### 1. Files đã được tạo:
```
utils/avatarGenerator.js          # Core avatar generation logic
pages/avatar-manager.html         # Web interface for avatar management
assets/css/avatar-manager.css     # Styling for avatar manager
models/User.js                    # Updated with avatar methods
routes/users.js                   # API endpoints for avatar operations
```

### 2. Tính năng chính:

#### Avatar Generator (`utils/avatarGenerator.js`)
- **15 màu sắc khác nhau** được tự động chọn dựa trên User ID
- **6 kiểu avatar** khác nhau:
  - `default`: Chữ cái đơn giản (Placehold.co)
  - `ui-avatars`: Chữ cái bo tròn với màu đẹp
  - `dicebear`: Avatar hình học nghệ thuật
  - `robohash`: Avatar robot độc đáo
  - `gravatar`: Identicon pattern
  - `multiavatar`: Avatar đa dạng phong cách

#### API Endpoints
```javascript
GET  /api/users/avatar-options      # Lấy tùy chọn avatar cho user hiện tại
PUT  /api/users/avatar-style        # Thay đổi style avatar
POST /api/users/generate-new-avatar # Tạo avatar ngẫu nhiên mới
PUT  /api/users/avatar              # Upload avatar từ URL tùy chỉnh
```

#### User Model Methods
```javascript
user.generateAvatarOptions()     # Tạo tất cả tùy chọn avatar
user.setAvatarStyle('ui-avatars') # Đổi style avatar
user.getFallbackAvatar()         # Lấy avatar backup
```

## 🚀 Sử dụng

### 1. Tự động tạo Avatar
```javascript
// Avatar được tự động tạo khi user đăng ký
const user = new User({
  firstName: 'Ngọc',
  lastName: 'Nghĩa',
  email: 'user@example.com'
});
await user.save(); // Avatar tự động được tạo
```

### 2. Web Interface
Truy cập: `http://localhost:3000/pages/avatar-manager.html`

**Tính năng:**
- Xem avatar hiện tại
- Chọn từ 6 kiểu khác nhau
- Xem trước trước khi áp dụng
- Upload avatar từ URL
- Tạo avatar ngẫu nhiên

### 3. Programmatic Usage
```javascript
const AvatarGenerator = require('./utils/avatarGenerator');

// Tạo avatar URL
const avatarUrl = AvatarGenerator.generateAvatarUrl(
  'Ngọc', 'Nghĩa', userId, 'ui-avatars'
);

// Lấy nhiều tùy chọn
const options = AvatarGenerator.generateAvatarOptions(
  'Ngọc', 'Nghĩa', userId
);

// Validate URL
const isValid = AvatarGenerator.isValidAvatarUrl(url);
```

### 4. Frontend Integration
```javascript
// Sử dụng API
const api = new ApiClient();

// Lấy tùy chọn avatar
const response = await api.request('/users/avatar-options');
const options = response.data.options;

// Thay đổi style
await api.request('/users/avatar-style', 'PUT', {
  style: 'ui-avatars'
});

// Tạo avatar mới
await api.request('/users/generate-new-avatar', 'POST');
```

## 🎯 Demo Data

Chạy script tạo demo:
```bash
node create-demo-data.js
```

**Demo accounts:**
- minh.hoang@example.com / 123456
- thu.anh@example.com / 123456  
- quang.dung@example.com / 123456
- lan.phuong@example.com / 123456
- tuan.anh@example.com / 123456

## 📊 Avatar Styles

### UI-Avatars (Recommended)
- **URL**: `ui-avatars.com/api/`
- **Features**: Màu đẹp, font tùy chỉnh, bo tròn
- **Best for**: General purpose

### DiceBear  
- **URL**: `api.dicebear.com/7.x/initials/svg`
- **Features**: SVG vector, modern design
- **Best for**: Professional look

### RoboHash
- **URL**: `robohash.org`
- **Features**: Unique robot avatars
- **Best for**: Fun, gaming themes

### Multiavatar
- **URL**: `api.multiavatar.com`
- **Features**: Diverse styles and themes
- **Best for**: Variety and uniqueness

### Gravatar
- **URL**: `gravatar.com/avatar`
- **Features**: Identicon patterns
- **Best for**: Fallback option

## 🔧 Configuration

### Colors
15 predefined colors in `AvatarGenerator.colors`:
```javascript
{ bg: '#FF6B6B', text: '#FFFFFF' }, // Red
{ bg: '#4ECDC4', text: '#FFFFFF' }, // Teal
{ bg: '#45B7D1', text: '#FFFFFF' }, // Blue
// ... more colors
```

### Auto-Generation Rules
Avatar được tự động tạo khi:
1. User đăng ký lần đầu
2. Tên được thay đổi (chỉ nếu avatar hiện tại là generated)
3. Avatar field trống

## 🎨 UI/UX Features

### Avatar Manager Page
- **Cosmic background** với Three.js
- **Glass morphism** design
- **Hover animations** và transitions
- **Toast notifications** cho feedback
- **Responsive** trên mobile
- **Keyboard navigation** support

### CSS Classes
```css
.avatar-card          # Avatar option cards
.avatar-preview       # Preview images
.current-avatar       # Current avatar with crown
.random-avatar-btn    # Animated random button
.glass-pane          # Consistent glass design
```

## 🚦 Error Handling

### Validation
- URL validation cho custom avatars
- HTTPS requirement for security
- File type checking (images only)
- Size limits and optimization

### Fallbacks
```javascript
// If avatar fails to load
const fallback = user.getFallbackAvatar();

// If service is down
const backup = AvatarGenerator.getFallbackAvatar(
  firstName, lastName, userId
);
```

## 🔐 Security

- **HTTPS only** for avatar URLs
- **URL validation** to prevent XSS
- **Content-Security-Policy** headers
- **Rate limiting** on avatar changes
- **No file uploads** (URL-based only)

## 📈 Performance

- **CDN-based** avatar services
- **Caching** with browser cache headers
- **Lazy loading** for avatar grids
- **Optimized images** (200x200 standard)
- **Fast generation** with MD5 hashing

## 🧪 Testing

### Manual Testing
1. Đăng ký user mới → Avatar tự động tạo
2. Truy cập avatar manager → Giao diện hoạt động
3. Chọn style khác → Avatar thay đổi
4. URL tùy chỉnh → Upload thành công
5. Tạo ngẫu nhiên → Avatar mới được tạo

### Automated Testing
```bash
node test-avatar.js  # Test avatar generation
```

## 🌟 Best Practices

1. **Consistent Colors**: Sử dụng color palette có sẵn
2. **Fallback Ready**: Luôn có plan B cho avatar
3. **Performance**: Cache và optimize images
4. **Accessibility**: Alt text và keyboard navigation
5. **Mobile First**: Responsive design
6. **User Choice**: Nhiều options để chọn

## 🔮 Future Enhancements

- [ ] Upload ảnh trực tiếp
- [ ] Crop và resize tools
- [ ] AI-generated avatars
- [ ] Avatar themes theo mùa
- [ ] Integration với social media
- [ ] Bulk avatar operations
- [ ] Avatar analytics
- [ ] Custom color picker

## 📞 Support

Nếu gặp vấn đề:
1. Check console logs
2. Verify API endpoints
3. Test với demo data
4. Check network connectivity
5. Validate user permissions

---

**Tạo bởi**: Cosmic Social Team  
**Version**: 1.0.0  
**Last Updated**: August 2025
