const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

// Update user location with high precision data
router.post('/update-location', auth, async (req, res) => {
  try {
    const { latitude, longitude, accuracy, timestamp, altitude, altitudeAccuracy, heading, speed } = req.body;
    
    // Validate required fields
    if (!latitude || !longitude || !accuracy) {
      return res.status(400).json({ 
        error: 'Missing required location data: latitude, longitude, accuracy' 
      });
    }
    
    // Validate data types and ranges
    if (typeof latitude !== 'number' || latitude < -90 || latitude > 90) {
      return res.status(400).json({ error: 'Invalid latitude value' });
    }
    
    if (typeof longitude !== 'number' || longitude < -180 || longitude > 180) {
      return res.status(400).json({ error: 'Invalid longitude value' });
    }
    
    if (typeof accuracy !== 'number' || accuracy < 0) {
      return res.status(400).json({ error: 'Invalid accuracy value' });
    }
    
    // Create location update object
    const locationUpdate = {
      coordinates: {
        latitude,
        longitude
      },
      accuracy,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
      lastLocationUpdate: new Date()
    };
    
    // Add optional precision data if available
    if (altitude !== undefined) locationUpdate.altitude = altitude;
    if (altitudeAccuracy !== undefined) locationUpdate.altitudeAccuracy = altitudeAccuracy;
    if (heading !== undefined) locationUpdate.heading = heading;
    if (speed !== undefined) locationUpdate.speed = speed;
    
    // Update user's location in database
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id || req.user.id || req.user.userId,
      { 
        $set: {
          'location': locationUpdate,
          'locationHistory': {
            $each: [{
              ...locationUpdate,
              recordedAt: new Date()
            }],
            $slice: -100 // Keep only last 100 location records
          }
        },
        $push: {
          'locationHistory': {
            $each: [{
              ...locationUpdate,
              recordedAt: new Date()
            }],
            $slice: -100
          }
        }
      },
      { new: true, select: 'location locationHistory' }
    );
    
    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      success: true,
      message: 'Location updated successfully',
      location: updatedUser.location,
      accuracy: accuracy
    });
    
  } catch (error) {
    console.error('Location update error:', error);
    res.status(500).json({ 
      error: 'Failed to update location',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get nearby users (for friend discovery on map)
router.get('/nearby-users', auth, async (req, res) => {
  try {
    const { radius = 5000 } = req.query; // Default 5km radius
    const currentUser = await User.findById(req.user._id || req.user.id || req.user.userId).select('location');
    
    if (!currentUser || !currentUser.location || !currentUser.location.coordinates) {
      return res.status(400).json({ error: 'Your location is not available' });
    }
    
    const userLat = currentUser.location.coordinates.latitude;
    const userLng = currentUser.location.coordinates.longitude;
    
    // Find nearby users using simple distance calculation since we don't have GeoJSON format
    const allUsers = await User.find({
      _id: { $ne: req.user._id || req.user.id || req.user.userId },
      'location.coordinates.latitude': { $exists: true },
      'location.coordinates.longitude': { $exists: true }
    }).select('username firstName lastName avatar location createdAt').limit(50);
    
    // Calculate distances and filter by radius
    const nearbyUsers = allUsers
      .map(user => {
        const lat1 = userLat;
        const lng1 = userLng;
        const lat2 = user.location.coordinates.latitude;
        const lng2 = user.location.coordinates.longitude;
        
        // Haversine formula for distance calculation
        const R = 6371000; // Earth radius in meters
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                 Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                 Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = R * c;
        
        return {
          _id: user._id,
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName,
          fullName: `${user.firstName} ${user.lastName}`,
          avatar: user.avatar,
          location: user.location,
          distance: Math.round(distance)
        };
      })
      .filter(user => user.distance <= parseInt(radius))
      .sort((a, b) => a.distance - b.distance);
    
    res.json({
      success: true,
      nearbyUsers,
      totalFound: nearbyUsers.length,
      searchRadius: parseInt(radius),
      userLocation: { latitude: userLat, longitude: userLng }
    });
    
  } catch (error) {
    console.error('Nearby users error:', error);
    res.status(500).json({ 
      error: 'Failed to find nearby users',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get user's location history
router.get('/location-history', auth, async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    
    const user = await User.findById(req.user._id || req.user.id || req.user.userId).select('locationHistory');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const history = user.locationHistory || [];
    const limitedHistory = history.slice(-parseInt(limit));
    
    res.json({
      success: true,
      locationHistory: limitedHistory,
      totalRecords: history.length
    });
    
  } catch (error) {
    console.error('Location history error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve location history',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Delete location data (privacy)
router.delete('/location', auth, async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id || req.user.id || req.user.userId,
      { 
        $unset: { 
          location: 1, 
          locationHistory: 1 
        } 
      },
      { new: true }
    );
    
    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      success: true,
      message: 'Location data deleted successfully'
    });
    
  } catch (error) {
    console.error('Delete location error:', error);
    res.status(500).json({ 
      error: 'Failed to delete location data',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
