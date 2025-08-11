const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

// Connect to MongoDB Atlas
mongoose.connect('mongodb+srv://hohuong15052005:Huong1505@cluster0.hqmjrm3.mongodb.net/cosmic-social-network?retryWrites=true&w=majority&appName=Cluster0&connectTimeoutMS=60000&socketTimeoutMS=60000')
    .then(() => {
        console.log('Connected to MongoDB Atlas');
        createTestUser();
    })
    .catch(err => {
        console.error('MongoDB connection error:', err);
        process.exit(1);
    });

async function createTestUser() {
    try {
        // Check if user already exists
        let user = await User.findOne({ email: 'test@example.com' });
        
        if (user) {
            console.log('Test user already exists:', user.email);
        } else {
            // Create new test user
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash('123456', salt);

            user = new User({
                firstName: 'Ngọc',
                lastName: 'Nghĩa',
                username: 'nghia_cosmic',
                email: 'test@example.com',
                password: hashedPassword,
                avatar: 'https://placehold.co/100x100/4F46E5/FFFFFF?text=NN',
                dateOfBirth: new Date('1990-01-01')
            });

            await user.save();
            console.log('Test user created:', user.email);
        }

        // Generate token
        const payload = {
            user: {
                id: user.id
            }
        };

        const token = jwt.sign(payload, '393be403480b7ad6788ce4e3a156bad2be39bc9e8ec6d623c1a74533e4fd7b44e55246a7ef36c16ea1306e492993b868b56dda8d685bb843086f8ce49bcbc0e5', { expiresIn: '7d' });
        console.log('Test token:', token);
        console.log('Use this token in localStorage.setItem("token", "' + token + '")');

        process.exit(0);
    } catch (error) {
        console.error('Error creating test user:', error);
        process.exit(1);
    }
}
