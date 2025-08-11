const mongoose = require('mongoose');
const User = require('./models/User');
const AvatarGenerator = require('./utils/avatarGenerator');
require('dotenv').config();

async function testAvatarGenerator() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://koikoi:3007@hqmjrm3.mongodb.net/cosmic_social?retryWrites=true&w=majority');
    console.log('✅ Kết nối MongoDB thành công');

    // Test avatar generation functions
    console.log('\n🎨 Test Avatar Generator:');
    console.log('═'.repeat(50));
    
    // Test basic generation
    const userId = new mongoose.Types.ObjectId();
    const firstName = 'Ngọc';
    const lastName = 'Nghĩa';
    
    console.log(`👤 User: ${firstName} ${lastName}`);
    console.log(`🆔 ID: ${userId}`);
    console.log('\n📸 Avatar URLs:');
    
    // Test different styles
    const styles = ['default', 'ui-avatars', 'dicebear', 'robohash', 'gravatar', 'multiavatar'];
    
    for (const style of styles) {
      const url = AvatarGenerator.generateAvatarUrl(firstName, lastName, userId, style);
      console.log(`  ${style.padEnd(12)} : ${url}`);
    }
    
    // Test avatar options
    console.log('\n🎯 Avatar Options:');
    const options = AvatarGenerator.generateAvatarOptions(firstName, lastName, userId);
    Object.entries(options).forEach(([key, url]) => {
      console.log(`  ${key.padEnd(12)} : ${url}`);
    });
    
    // Test preview set
    console.log('\n👀 Preview Set:');
    const previewSet = AvatarGenerator.generatePreviewSet(firstName, lastName, userId);
    previewSet.forEach(item => {
      console.log(`  ${item.name.padEnd(15)} (${item.style.padEnd(10)}) : ${item.url}`);
    });
    
    // Test color generation
    console.log('\n🎨 Color Generation:');
    for (let i = 0; i < 5; i++) {
      const testId = new mongoose.Types.ObjectId();
      const color = AvatarGenerator.getColorFromString(testId.toString());
      console.log(`  ID: ${testId} => BG: ${color.bg}, Text: ${color.text}`);
    }
    
    // Update existing users with new avatars
    console.log('\n🔄 Cập nhật avatar cho users hiện có:');
    console.log('═'.repeat(50));
    
    const users = await User.find({});
    console.log(`Tìm thấy ${users.length} users`);
    
    for (const user of users) {
      const oldAvatar = user.avatar;
      
      // Generate new avatar
      const newAvatar = AvatarGenerator.getDefaultAvatar(
        user.firstName,
        user.lastName,
        user._id
      );
      
      user.avatar = newAvatar;
      await user.save();
      
      console.log(`✅ ${user.firstName} ${user.lastName}:`);
      console.log(`   Old: ${oldAvatar}`);
      console.log(`   New: ${newAvatar}`);
      console.log('');
    }
    
    // Test user methods
    if (users.length > 0) {
      const testUser = users[0];
      console.log('\n🧪 Test User Methods:');
      console.log('═'.repeat(50));
      
      console.log(`Testing with: ${testUser.firstName} ${testUser.lastName}`);
      
      // Test avatar options
      const userOptions = testUser.generateAvatarOptions();
      console.log('\nAvatar Options:');
      Object.entries(userOptions).forEach(([key, url]) => {
        console.log(`  ${key}: ${url}`);
      });
      
      // Test style change
      console.log('\nTesting style changes:');
      const styles = ['ui-avatars', 'dicebear', 'robohash'];
      for (const style of styles) {
        const newUrl = testUser.setAvatarStyle(style);
        console.log(`  ${style}: ${newUrl}`);
      }
      
      // Save final version
      await testUser.save();
      console.log(`Final avatar saved: ${testUser.avatar}`);
    }
    
    console.log('\n✅ Test hoàn tất!');
    console.log('\n📝 Hướng dẫn sử dụng:');
    console.log('1. Chạy server: node server.js');
    console.log('2. Truy cập: http://localhost:3000/pages/avatar-manager.html');
    console.log('3. Đăng nhập để test tính năng avatar');
    
  } catch (error) {
    console.error('❌ Lỗi test avatar generator:', error);
  } finally {
    mongoose.connection.close();
  }
}

// Run test
testAvatarGenerator();
