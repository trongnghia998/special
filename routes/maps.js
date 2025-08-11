const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

// Get nearby users
router.get('/nearby-users', auth, async (req, res) => {
  try {
    console.log('Getting nearby users for:', req.user.id);
    
    // Get current user to check if they have location
    const currentUser = await User.findById(req.user.id);
    if (!currentUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // For now, return some demo users with locations
    // In a real app, you would calculate distance based on coordinates
    const demoUsers = [
      {
        _id: 'demo1',
        firstName: 'Cosmo',
        lastName: 'Explorer',
        username: 'cosmo_explorer',
        avatar: 'https://placehold.co/48x48/8A2BE2/FFFFFF?text=C',
        distance: 2.5,
        mapLocation: {
          latitude: 10.762622 + 0.01,
          longitude: 106.660172 + 0.01,
          updatedAt: new Date()
        }
      },
      {
        _id: 'demo2',
        firstName: 'Galaxy',
        lastName: 'Gazer',
        username: 'galaxy_gazer',
        avatar: 'https://placehold.co/48x48/00BFFF/FFFFFF?text=G',
        distance: 1.8,
        mapLocation: {
          latitude: 10.762622 - 0.005,
          longitude: 106.660172 + 0.008,
          updatedAt: new Date()
        }
      },
      {
        _id: 'demo3',
        firstName: 'Star',
        lastName: 'Walker',
        username: 'star_walker',
        avatar: 'https://placehold.co/48x48/FF6B6B/FFFFFF?text=S',
        distance: 3.2,
        mapLocation: {
          latitude: 10.762622 + 0.005,
          longitude: 106.660172 - 0.01,
          updatedAt: new Date()
        }
      }
    ];

    res.json({
      success: true,
      users: demoUsers,
      message: 'Nearby users retrieved successfully'
    });

  } catch (error) {
    console.error('Get nearby users error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Update user location
router.post('/update-location', auth, async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    
    if (!latitude || !longitude) {
      return res.status(400).json({ success: false, message: 'Latitude and longitude are required' });
    }

    console.log('Updating location for user:', req.user.id, 'to:', { latitude, longitude });

    // Update user location in database
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      {
        $set: {
          mapLocation: {
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            updatedAt: new Date()
          }
        }
      },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      location: updatedUser.mapLocation,
      message: 'Location updated successfully'
    });

  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get user location by ID
router.get('/user/:userId/location', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId).select('mapLocation firstName lastName username');
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!user.mapLocation) {
      return res.status(404).json({ success: false, message: 'User location not found' });
    }

    res.json({
      success: true,
      location: user.mapLocation,
      user: {
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username
      }
    });

  } catch (error) {
    console.error('Get user location error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
