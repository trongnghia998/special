const mongoose = require('mongoose');
require('dotenv').config();

console.log('🔍 Testing MongoDB Atlas connection...');
console.log('📋 Connection string:', process.env.MONGODB_URI.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@'));
console.log('🌐 Your current IP:', '42.118.184.80');
console.log('');

const testConnection = async () => {
  try {
    console.log('⏳ Attempting to connect to MongoDB Atlas...');
    
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 30000,
      connectTimeoutMS: 30000,
    });

    console.log('✅ SUCCESS! Connected to MongoDB Atlas');
    console.log('🎯 Database:', conn.connection.name);
    console.log('🏠 Host:', conn.connection.host);
    console.log('🔌 Port:', conn.connection.port);
    console.log('📊 Ready state:', conn.connection.readyState);
    
    // Test a simple operation
    const collections = await conn.connection.db.listCollections().toArray();
    console.log('📁 Available collections:', collections.length);
    
    await mongoose.connection.close();
    console.log('📴 Connection closed successfully');
    process.exit(0);

  } catch (error) {
    console.error('❌ FAILED to connect to MongoDB Atlas');
    console.error('🔍 Error details:', error.message);
    
    if (error.message.includes('IP')) {
      console.log('');
      console.log('💡 SOLUTION STEPS:');
      console.log('1. Go to https://cloud.mongodb.com/');
      console.log('2. Select your project and cluster');
      console.log('3. Go to Network Access (or Security > Network Access)');
      console.log('4. Click "Add IP Address"');
      console.log('5. Add your current IP: 42.118.184.80');
      console.log('   OR add 0.0.0.0/0 to allow all IPs (development only)');
      console.log('6. Save and wait for the changes to take effect (1-2 minutes)');
    }
    
    if (error.message.includes('authentication')) {
      console.log('');
      console.log('🔐 Check your database credentials:');
      console.log('- Username: hohuong15052005');
      console.log('- Make sure the password is correct');
      console.log('- Ensure the user has read/write permissions');
    }
    
    process.exit(1);
  }
};

testConnection();
