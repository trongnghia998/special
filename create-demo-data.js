const mongoose = require('mongoose');
const User = require('./models/User');
const Post = require('./models/Post');
const AvatarGenerator = require('./utils/avatarGenerator');
require('dotenv').config();

const demoUsers = [
  {
    firstName: 'Minh',
    lastName: 'Hoàng',
    username: 'minhhoang',
    email: 'minh.hoang@example.com',
    password: '123456',
    bio: 'Yêu thiên văn học và khám phá vũ trụ 🌌',
    location: 'Hà Nội, Việt Nam'
  },
  {
    firstName: 'Thu',
    lastName: 'Anh',
    username: 'thuanh',
    email: 'thu.anh@example.com',
    password: '123456',
    bio: 'Nhiếp ảnh gia và người yêu thiên nhiên 📸✨',
    location: 'Hồ Chí Minh, Việt Nam'
  },
  {
    firstName: 'Quang',
    lastName: 'Dũng',
    username: 'quangdung',
    email: 'quang.dung@example.com',
    password: '123456',
    bio: 'Developer và space enthusiast 🚀💻',
    location: 'Đà Nẵng, Việt Nam'
  },
  {
    firstName: 'Lan',
    lastName: 'Phương',
    username: 'lanphuong',
    email: 'lan.phuong@example.com',
    password: '123456',
    bio: 'Khoa học gia và nhà nghiên cứu vũ trụ 🔬🌠',
    location: 'Cần Thơ, Việt Nam'
  },
  {
    firstName: 'Tuấn',
    lastName: 'Anh',
    username: 'tuananh',
    email: 'tuan.anh@example.com',
    password: '123456',
    bio: 'Pilot và người đam mê bay lượn ✈️☁️',
    location: 'Hải Phòng, Việt Nam'
  }
];

const demoPosts = [
  {
    content: 'Đêm nay trời quá đẹp! Nhìn thấy rõ dải Ngân Hà từ sân thượng nhà mình 🌌 #astronomy #stargazing #vietnam',
    hashtags: ['astronomy', 'stargazing', 'vietnam']
  },
  {
    content: 'Vừa chụp được ảnh mặt trăng siêu đẹp qua kính thiên văn. Ai muốn xem không? 📸🌙 #photography #moon',
    hashtags: ['photography', 'moon']
  },
  {
    content: 'Hôm nay code xong app theo dõi ISS (International Space Station). Ai muốn thử không? 🚀💻 #coding #space #iss',
    hashtags: ['coding', 'space', 'iss']
  },
  {
    content: 'Vừa đọc xong nghiên cứu mới về exoplanets. Khoa học vũ trụ thật là thú vị! 🪐🔬 #science #exoplanets',
    hashtags: ['science', 'exoplanets']
  },
  {
    content: 'Bay lên độ cao 3000m hôm nay, cảm giác gần gũi với bầu trời vô cùng! ✈️☁️ #flying #sky #freedom',
    hashtags: ['flying', 'sky', 'freedom']
  },
  {
    content: 'Meteorite shower tối nay! Ai muốn cùng đi quan sát không? Địa điểm: Núi Bà Đen 🌠⭐ #meteorshower #astronomy',
    hashtags: ['meteorshower', 'astronomy']
  }
];

async function createDemoData() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://koikoi:3007@hqmjrm3.mongodb.net/cosmic_social?retryWrites=true&w=majority');
    console.log('✅ Kết nối MongoDB thành công');

    console.log('\n🎭 Tạo Demo Users với Avatar đẹp:');
    console.log('═'.repeat(60));
    
    const createdUsers = [];
    
    for (const [index, userData] of demoUsers.entries()) {
      // Check if user already exists
      const existingUser = await User.findOne({ 
        $or: [{ email: userData.email }, { username: userData.username }] 
      });
      
      if (existingUser) {
        console.log(`👤 User ${userData.firstName} ${userData.lastName} đã tồn tại`);
        createdUsers.push(existingUser);
        continue;
      }
      
      // Create new user
      const user = new User(userData);
      
      // Set different avatar styles for variety
      const styles = ['ui-avatars', 'dicebear', 'multiavatar', 'robohash'];
      const style = styles[index % styles.length];
      user.setAvatarStyle(style);
      
      await user.save();
      createdUsers.push(user);
      
      console.log(`✅ Tạo user: ${user.firstName} ${user.lastName}`);
      console.log(`   Username: @${user.username}`);
      console.log(`   Avatar: ${user.avatar}`);
      console.log(`   Style: ${style}`);
      console.log('');
    }
    
    console.log(`📊 Tổng cộng: ${createdUsers.length} users`);
    
    console.log('\n📝 Tạo Demo Posts:');
    console.log('═'.repeat(60));
    
    for (const [index, postData] of demoPosts.entries()) {
      const user = createdUsers[index % createdUsers.length];
      
      const post = new Post({
        ...postData,
        author: user._id,
        // Don't set likes count directly - will be populated through user interactions
        createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) // Random time in last 7 days
      });
      
      await post.save();
      
      // Add post to user's posts array
      user.posts.push(post._id);
      await user.save();
      
      console.log(`✅ Tạo post của ${user.firstName}: "${postData.content.substring(0, 50)}..."`);
    }
    
    console.log('\n🔗 Tạo Follow relationships:');
    console.log('═'.repeat(60));
    
    // Create some follow relationships
    for (let i = 0; i < createdUsers.length; i++) {
      const user = createdUsers[i];
      
      // Each user follows 2-3 random other users
      const followCount = Math.floor(Math.random() * 2) + 2;
      const otherUsers = createdUsers.filter((_, index) => index !== i);
      const usersToFollow = otherUsers.sort(() => 0.5 - Math.random()).slice(0, followCount);
      
      for (const userToFollow of usersToFollow) {
        if (!user.following.includes(userToFollow._id)) {
          user.following.push(userToFollow._id);
          userToFollow.followers.push(user._id);
          
          await user.save();
          await userToFollow.save();
          
          console.log(`👥 ${user.firstName} đang follow ${userToFollow.firstName}`);
        }
      }
    }
    
    console.log('\n📈 Thống kê Demo Data:');
    console.log('═'.repeat(60));
    
    const totalUsers = await User.countDocuments();
    const totalPosts = await Post.countDocuments();
    
    console.log(`👤 Tổng số users: ${totalUsers}`);
    console.log(`📝 Tổng số posts: ${totalPosts}`);
    
    console.log('\n🎨 Avatar Examples:');
    console.log('═'.repeat(60));
    
    for (const user of createdUsers) {
      const options = user.generateAvatarOptions();
      console.log(`${user.firstName} ${user.lastName}:`);
      console.log(`  Current: ${user.avatar}`);
      console.log(`  Initials: ${options.initials}`);
      console.log(`  Robot: ${options.robot}`);
      console.log('');
    }
    
    console.log('✅ Tạo demo data hoàn tất!');
    console.log('\n📝 Hướng dẫn test:');
    console.log('1. Truy cập: http://localhost:3000/pages/home.html');
    console.log('2. Đăng nhập với các tài khoản:');
    demoUsers.forEach(user => {
      console.log(`   - Email: ${user.email}, Password: 123456`);
    });
    console.log('3. Test avatar manager: http://localhost:3000/pages/avatar-manager.html');
    
  } catch (error) {
    console.error('❌ Lỗi tạo demo data:', error);
  } finally {
    mongoose.connection.close();
  }
}

// Run the script
createDemoData();
