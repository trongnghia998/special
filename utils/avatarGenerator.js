const crypto = require('crypto');

/**
 * Tạo avatar mặc định cho người dùng
 */
class AvatarGenerator {
  // Palette màu sắc cho avatar
  static colors = [
    { bg: '#FF6B6B', text: '#FFFFFF' }, // Đỏ
    { bg: '#4ECDC4', text: '#FFFFFF' }, // Teal  
    { bg: '#45B7D1', text: '#FFFFFF' }, // Xanh dương
    { bg: '#96CEB4', text: '#FFFFFF' }, // Xanh lá
    { bg: '#FFEAA7', text: '#2D3436' }, // Vàng
    { bg: '#DDA0DD', text: '#FFFFFF' }, // Tím nhạt
    { bg: '#98D8C8', text: '#FFFFFF' }, // Mint
    { bg: '#F7DC6F', text: '#2D3436' }, // Vàng nhạt
    { bg: '#BB8FCE', text: '#FFFFFF' }, // Tím
    { bg: '#85C1E9', text: '#FFFFFF' }, // Xanh da trời
    { bg: '#F8C471', text: '#2D3436' }, // Cam nhạt
    { bg: '#82E0AA', text: '#FFFFFF' }, // Xanh lá nhạt
    { bg: '#F1948A', text: '#FFFFFF' }, // Hồng
    { bg: '#85929E', text: '#FFFFFF' }, // Xám
    { bg: '#D7BDE2', text: '#2D3436' }, // Lavender
  ];

  /**
   * Lấy màu avatar dựa trên user ID hoặc username
   */
  static getColorFromString(str) {
    const hash = crypto.createHash('md5').update(str).digest('hex');
    const index = parseInt(hash.substr(0, 8), 16) % this.colors.length;
    return this.colors[index];
  }

  /**
   * Lấy initials từ tên đầy đủ
   */
  static getInitials(firstName, lastName) {
    const firstInitial = firstName ? firstName.charAt(0).toUpperCase() : '';
    const lastInitial = lastName ? lastName.charAt(0).toUpperCase() : '';
    return firstInitial + lastInitial;
  }

  /**
   * Tạo URL avatar mặc định với dịch vụ external
   */
  static generateAvatarUrl(firstName, lastName, userId, style = 'default') {
    const initials = this.getInitials(firstName, lastName);
    const color = this.getColorFromString(userId.toString());
    
    // Loại bỏ ký tự # từ màu
    const bgColor = color.bg.replace('#', '');
    const textColor = color.text.replace('#', '');
    
    switch (style) {
      case 'dicebear':
        // Sử dụng DiceBear API cho avatar đẹp hơn
        return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(firstName + ' ' + lastName)}&backgroundColor=${bgColor}&color=${textColor}&fontSize=40`;
        
      case 'ui-avatars':
        // Sử dụng UI Avatars
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(firstName + ' ' + lastName)}&background=${bgColor}&color=${textColor}&size=200&font-size=0.6&rounded=true&bold=true`;
        
      case 'multiavatar':
        // Sử dụng Multiavatar cho avatar unique
        return `https://api.multiavatar.com/${encodeURIComponent(firstName + lastName + userId)}.svg?apikey=multiavatar`;
        
      case 'robohash':
        // Robot avatar style
        return `https://robohash.org/${encodeURIComponent(userId)}?set=set4&size=200x200`;
        
      case 'gravatar':
        // Gravatar với fallback
        const emailHash = crypto.createHash('md5').update((firstName + lastName + '@default.com').toLowerCase()).digest('hex');
        return `https://www.gravatar.com/avatar/${emailHash}?s=200&d=identicon`;
        
      default:
        // Placeholder.co với màu tùy chỉnh
        return `https://placehold.co/200x200/${bgColor}/${textColor}?text=${initials}`;
    }
  }

  /**
   * Tạo nhiều tùy chọn avatar cho user chọn
   */
  static generateAvatarOptions(firstName, lastName, userId) {
    return {
      default: this.generateAvatarUrl(firstName, lastName, userId, 'default'),
      initials: this.generateAvatarUrl(firstName, lastName, userId, 'ui-avatars'),
      geometric: this.generateAvatarUrl(firstName, lastName, userId, 'dicebear'),
      robot: this.generateAvatarUrl(firstName, lastName, userId, 'robohash'),
      identicon: this.generateAvatarUrl(firstName, lastName, userId, 'gravatar'),
      multiavatar: this.generateAvatarUrl(firstName, lastName, userId, 'multiavatar')
    };
  }

  /**
   * Lấy avatar mặc định tốt nhất
   */
  static getDefaultAvatar(firstName, lastName, userId) {
    return this.generateAvatarUrl(firstName, lastName, userId, 'ui-avatars');
  }

  /**
   * Tạo avatar fallback khi không có ảnh
   */
  static getFallbackAvatar(firstName = 'User', lastName = '', userId = 'default') {
    return this.generateAvatarUrl(firstName, lastName, userId, 'ui-avatars');
  }

  /**
   * Validate avatar URL
   */
  static isValidAvatarUrl(url) {
    try {
      const parsedUrl = new URL(url);
      return parsedUrl.protocol === 'https:' && parsedUrl.hostname;
    } catch {
      return false;
    }
  }

  /**
   * Tạo avatar preview cho admin/testing
   */
  static generatePreviewSet(firstName, lastName, userId) {
    const styles = ['default', 'ui-avatars', 'dicebear', 'robohash', 'gravatar', 'multiavatar'];
    return styles.map(style => ({
      style,
      url: this.generateAvatarUrl(firstName, lastName, userId, style),
      name: this.getStyleDisplayName(style)
    }));
  }

  static getStyleDisplayName(style) {
    const displayNames = {
      'default': 'Chữ cái đơn giản',
      'ui-avatars': 'Chữ cái bo tròn',
      'dicebear': 'Hình học',
      'robohash': 'Robot',
      'gravatar': 'Identicon',
      'multiavatar': 'Đa dạng'
    };
    return displayNames[style] || style;
  }
}

module.exports = AvatarGenerator;
