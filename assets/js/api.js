// API Configuration for Real MongoDB Atlas Backend - Updated Version
const DEV_API_URL = 'http://localhost:3000/api';  // Local development backend (FIXED PORT)
const PROD_API_URL = 'https://your-backend-api.vercel.app/api'; // Production backend

// Choose API URL based on environment
const CURRENT_API_URL = window.location.hostname === 'localhost' ? DEV_API_URL : PROD_API_URL;

console.log('🔗 Using API URL:', CURRENT_API_URL);

// API utility functions
class ApiClient {
  constructor() {
    this.token = localStorage.getItem('token');
  }

  // Set token for authenticated requests
  setToken(token) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  // Remove token
  removeToken() {
    this.token = null;
    localStorage.removeItem('token');
  }

  // Get headers with token
  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
    };
    
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    
    return headers;
  }

  // Generic API request with real MongoDB connection
  async request(endpoint, methodOrOptions = 'GET', body = null) {
    const url = `${CURRENT_API_URL}${endpoint}`;
    
    // Handle both calling patterns:
    // 1. request(endpoint, {method: 'POST', body: {...}}) - New pattern
    // 2. request(endpoint, 'POST', {...}) - Legacy pattern
    let options = {};
    if (typeof methodOrOptions === 'string') {
      // Legacy pattern: method as second param, body as third
      options = {
        method: methodOrOptions.toUpperCase(),
        ...(body && { body: JSON.stringify(body) })
      };
    } else {
      // New pattern: options object as second param
      options = methodOrOptions;
    }
    
    console.log('🌐 Making request to:', url);
    console.log('📋 Method:', options.method || 'GET');
    console.log('📋 Body:', options.body || null);
    
    const config = {
      method: 'GET',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...this.getHeaders(),
      },
      ...options,
    };

    try {
      console.log('📤 Sending request with config:', {
        method: config.method,
        credentials: config.credentials,
        headers: config.headers,
        body: config.body ? 'Present' : 'None'
      });
      
      const response = await fetch(url, config);
      
      console.log('📥 Response status:', response.status);
      console.log('📥 Response headers:', response.headers);
      
      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        console.error('❌ Response is not JSON, content-type:', contentType);
        throw new Error('Server returned non-JSON response');
      }
      
      const data = await response.json();
      console.log('📄 Response data:', data);

      if (!response.ok) {
        throw new Error(data.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      return data;
    } catch (error) {
      console.error('❌ API Error:', error);
      console.error('🔗 Failed URL:', url);
      
      // Check if it's a network error
      if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
        console.error('🌐 Network Error: Cannot reach backend server');
        console.error('💡 Make sure your backend is running and CORS is configured');
        throw new Error('Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.');
      }
      
      throw error;
    }
  }

  // Authentication APIs
  async register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async login(loginData) {
    // Support both object {email, password} and separate parameters
    let email, password;
    if (typeof loginData === 'object') {
      email = loginData.email;
      password = loginData.password;
    } else {
      email = loginData;
      password = arguments[1];
    }
    
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async logout() {
    return this.request('/auth/logout', {
      method: 'POST',
    });
  }

  async forgotPassword(email) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(token, password) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  }

  async getCurrentUser() {
    return this.request('/auth/me');
  }

  // User APIs
  async getUserProfile(userId) {
    return this.request(`/users/profile/${userId}`);
  }

  async updateProfile(profileData) {
    return this.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  async followUser(userId) {
    return this.request(`/users/follow/${userId}`, {
      method: 'POST',
    });
  }

  async searchUsers(query, page = 1, limit = 20) {
    const params = new URLSearchParams({ q: query, page, limit });
    return this.request(`/users/search?${params}`);
  }

  async getUserSuggestions() {
    return this.request('/users/suggestions');
  }

  // Post APIs
  async createPost(postData) {
    return this.request('/posts', {
      method: 'POST',
      body: JSON.stringify(postData),
    });
  }

  async getFeed(page = 1, limit = 10) {
    const params = new URLSearchParams({ page, limit });
    return this.request(`/posts/feed?${params}`);
  }

  async getTrendingPosts(limit = 20) {
    const params = new URLSearchParams({ limit });
    return this.request(`/posts/trending?${params}`);
  }

  async getPost(postId) {
    return this.request(`/posts/${postId}`);
  }

  async updatePost(postId, postData) {
    return this.request(`/posts/${postId}`, {
      method: 'PUT',
      body: JSON.stringify(postData),
    });
  }

  async deletePost(postId) {
    return this.request(`/posts/${postId}`, {
      method: 'DELETE',
    });
  }

  async likePost(postId) {
    return this.request(`/posts/${postId}/like`, {
      method: 'POST',
    });
  }

  async commentOnPost(postId, content) {
    return this.request(`/posts/${postId}/comment`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  async sharePost(postId, message = '') {
    return this.request(`/posts/${postId}/share`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  }

  async getUserPosts(userId, page = 1, limit = 10) {
    const params = new URLSearchParams({ page, limit });
    return this.request(`/posts/user/${userId}?${params}`);
  }

  async searchPosts(query, page = 1, limit = 10) {
    const params = new URLSearchParams({ q: query, page, limit });
    return this.request(`/posts/search?${params}`);
  }

  // Message APIs
  async getConversations(page = 1, limit = 20) {
    const params = new URLSearchParams({ page, limit });
    return this.request(`/messages/conversations?${params}`);
  }

  async getConversation(userId, page = 1, limit = 50) {
    const params = new URLSearchParams({ page, limit });
    return this.request(`/messages/conversation/${userId}?${params}`);
  }

  async sendMessage(recipient, content, messageType = 'text') {
    return this.request('/messages', {
      method: 'POST',
      body: JSON.stringify({ recipient, content, messageType }),
    });
  }

  async editMessage(messageId, content) {
    return this.request(`/messages/${messageId}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    });
  }

  async deleteMessage(messageId, deleteFor = 'self') {
    return this.request(`/messages/${messageId}`, {
      method: 'DELETE',
      body: JSON.stringify({ deleteFor }),
    });
  }

  async getUnreadCount() {
    return this.request('/messages/unread-count');
  }

  // Upload APIs
  async uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);
    
    return this.request('/upload/image', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.token}` }, // Remove Content-Type for FormData
      body: formData,
    });
  }

  async uploadVideo(file) {
    const formData = new FormData();
    formData.append('video', file);
    
    return this.request('/upload/video', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.token}` },
      body: formData,
    });
  }

  async uploadAvatar(file) {
    const formData = new FormData();
    formData.append('avatar', file);
    
    return this.request('/upload/avatar', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.token}` },
      body: formData,
    });
  }

  async uploadCoverPhoto(file) {
    const formData = new FormData();
    formData.append('coverPhoto', file);
    
    return this.request('/upload/cover-photo', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.token}` },
      body: formData,
    });
  }
}

// Create global API client instance
const apiClient = new ApiClient();

// Utility functions
const showNotification = (message, type = 'info') => {
  // Create notification element
  const notification = document.createElement('div');
  notification.className = `fixed top-4 right-4 p-4 rounded-lg text-white z-50 transform transition-all duration-300 translate-x-full`;
  
  switch (type) {
    case 'success':
      notification.classList.add('bg-green-500');
      break;
    case 'error':
      notification.classList.add('bg-red-500');
      break;
    case 'warning':
      notification.classList.add('bg-yellow-500');
      break;
    default:
      notification.classList.add('bg-blue-500');
  }
  
  notification.textContent = message;
  document.body.appendChild(notification);
  
  // Animate in
  setTimeout(() => {
    notification.classList.remove('translate-x-full');
  }, 100);
  
  // Remove after 5 seconds
  setTimeout(() => {
    notification.classList.add('translate-x-full');
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 300);
  }, 5000);
};

// Check if user is logged in
const isLoggedIn = () => {
  return !!localStorage.getItem('token');
};

// Redirect to login if not authenticated
const requireAuth = () => {
  if (!isLoggedIn()) {
    window.location.href = '/';
    return false;
  }
  return true;
};

// Format date for display
const formatDate = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  
  // Less than a minute ago
  if (diff < 60000) {
    return 'Vừa xong';
  }
  
  // Less than an hour ago
  if (diff < 3600000) {
    const minutes = Math.floor(diff / 60000);
    return `${minutes} phút trước`;
  }
  
  // Less than a day ago
  if (diff < 86400000) {
    const hours = Math.floor(diff / 3600000);
    return `${hours} giờ trước`;
  }
  
  // Less than a week ago
  if (diff < 604800000) {
    const days = Math.floor(diff / 86400000);
    return `${days} ngày trước`;
  }
  
  // Format as date
  return date.toLocaleDateString('vi-VN');
};

// Format number with K, M suffixes
const formatNumber = (num) => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
};

// Debounce function for search inputs
const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Export for use in other files
window.apiClient = apiClient;
window.showNotification = showNotification;
window.isLoggedIn = isLoggedIn;
window.requireAuth = requireAuth;
window.formatDate = formatDate;
window.formatNumber = formatNumber;
window.debounce = debounce;
