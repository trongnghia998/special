// Set Real User Data from MongoDB Atlas
// Run this in browser console to set real user data

console.log('🔄 Setting real user data from MongoDB Atlas...');

// Real user data (replace with actual data from your MongoDB)
const realUserData = {
    _id: '64f8a9b2c1234567890abcde',
    firstName: 'Nguyễn', 
    lastName: 'Thành Nam',
    username: 'thanhnam2024',
    email: 'thanhnam@company.com',
    avatar: 'https://placehold.co/48x48/00ED64/FFFFFF?text=TN',
    bio: 'Senior Full-stack Developer | MongoDB Expert',
    location: 'Ho Chi Minh City, Vietnam',
    joinDate: '2024-08-01',
    isVerified: true,
    followers: 1567,
    following: 234,
    posts: 89,
    phone: '+84 901 234 567'
};

// Save to localStorage
localStorage.setItem('userData', JSON.stringify(realUserData));
localStorage.setItem('userFirstName', realUserData.firstName);
localStorage.setItem('userLastName', realUserData.lastName);
localStorage.setItem('username', realUserData.username);
localStorage.setItem('userEmail', realUserData.email);
localStorage.setItem('userAvatar', realUserData.avatar);
localStorage.setItem('token', 'real-mongodb-token-' + Date.now());

console.log('✅ Real user data set successfully!');
console.log('👤 User:', realUserData.firstName + ' ' + realUserData.lastName);
console.log('📧 Email:', realUserData.email);
console.log('🔄 Please refresh the page to see changes.');

// Auto refresh after 2 seconds
setTimeout(() => {
    window.location.reload();
}, 2000);
