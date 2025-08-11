const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');

const router = express.Router();

// Configure multer for file upload
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow images, videos, and common file types
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'video/mp4',
      'video/avi',
      'video/mov',
      'audio/mp3',
      'audio/wav',
      'audio/ogg',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Định dạng file không được hỗ trợ'), false);
    }
  }
});

// @route   POST /api/upload/image
// @desc    Upload single image
// @access  Private
router.post('/image', auth, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn file ảnh'
      });
    }

    // In production, you would upload to cloud storage like Cloudinary, AWS S3, etc.
    // For development, we'll simulate the upload
    const mockImageUrl = `https://placehold.co/600x400/4F46E5/FFFFFF?text=Uploaded+Image`;
    
    res.json({
      success: true,
      message: 'Tải ảnh lên thành công',
      url: mockImageUrl,
      publicId: `image_${Date.now()}`,
      fileName: req.file.originalname,
      size: req.file.size,
      mimeType: req.file.mimetype
    });

  } catch (error) {
    console.error('Upload image error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi tải ảnh lên'
    });
  }
});

// @route   POST /api/upload/video
// @desc    Upload single video
// @access  Private
router.post('/video', auth, upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn file video'
      });
    }

    // Validate video file size (max 50MB)
    if (req.file.size > 50 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: 'Video quá lớn. Kích thước tối đa là 50MB'
      });
    }

    // In production, upload to cloud storage
    const mockVideoUrl = `https://sample-videos.com/zip/10/mp4/SampleVideo_360x240_1mb.mp4`;
    const mockThumbnail = `https://placehold.co/360x240/4F46E5/FFFFFF?text=Video+Thumbnail`;
    
    res.json({
      success: true,
      message: 'Tải video lên thành công',
      url: mockVideoUrl,
      thumbnail: mockThumbnail,
      publicId: `video_${Date.now()}`,
      fileName: req.file.originalname,
      size: req.file.size,
      mimeType: req.file.mimetype,
      duration: 60 // Mock duration in seconds
    });

  } catch (error) {
    console.error('Upload video error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi tải video lên'
    });
  }
});

// @route   POST /api/upload/multiple-images
// @desc    Upload multiple images
// @access  Private
router.post('/multiple-images', auth, upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn ít nhất một file ảnh'
      });
    }

    // Process multiple images
    const uploadedImages = req.files.map((file, index) => ({
      url: `https://placehold.co/600x400/4F46E5/FFFFFF?text=Image+${index + 1}`,
      publicId: `image_${Date.now()}_${index}`,
      fileName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
      alt: `Uploaded image ${index + 1}`
    }));

    res.json({
      success: true,
      message: `Tải lên ${uploadedImages.length} ảnh thành công`,
      images: uploadedImages
    });

  } catch (error) {
    console.error('Upload multiple images error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi tải ảnh lên'
    });
  }
});

// @route   POST /api/upload/file
// @desc    Upload general file
// @access  Private
router.post('/file', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn file'
      });
    }

    // In production, upload to cloud storage
    const mockFileUrl = `https://example.com/files/uploaded_file_${Date.now()}`;
    
    res.json({
      success: true,
      message: 'Tải file lên thành công',
      url: mockFileUrl,
      publicId: `file_${Date.now()}`,
      fileName: req.file.originalname,
      size: req.file.size,
      mimeType: req.file.mimetype
    });

  } catch (error) {
    console.error('Upload file error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi tải file lên'
    });
  }
});

// @route   DELETE /api/upload/:publicId
// @desc    Delete uploaded file
// @access  Private
router.delete('/:publicId', auth, async (req, res) => {
  try {
    const { publicId } = req.params;

    // In production, delete from cloud storage using publicId
    // For now, just simulate successful deletion
    
    res.json({
      success: true,
      message: 'Xóa file thành công'
    });

  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi xóa file'
    });
  }
});

// @route   POST /api/upload/avatar
// @desc    Upload avatar
// @access  Private
router.post('/avatar', auth, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn file avatar'
      });
    }

    // Validate image file
    if (!req.file.mimetype.startsWith('image/')) {
      return res.status(400).json({
        success: false,
        message: 'Avatar phải là file ảnh'
      });
    }

    // Validate file size (max 5MB for avatar)
    if (req.file.size > 5 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: 'Avatar quá lớn. Kích thước tối đa là 5MB'
      });
    }

    // In production, upload to cloud storage and resize to standard avatar size
    const mockAvatarUrl = `https://placehold.co/200x200/4F46E5/FFFFFF?text=Avatar`;
    
    res.json({
      success: true,
      message: 'Tải avatar lên thành công',
      url: mockAvatarUrl,
      publicId: `avatar_${Date.now()}`,
      fileName: req.file.originalname,
      size: req.file.size,
      mimeType: req.file.mimetype
    });

  } catch (error) {
    console.error('Upload avatar error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi tải avatar lên'
    });
  }
});

// @route   POST /api/upload/cover-photo
// @desc    Upload cover photo
// @access  Private
router.post('/cover-photo', auth, upload.single('coverPhoto'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn file ảnh bìa'
      });
    }

    // Validate image file
    if (!req.file.mimetype.startsWith('image/')) {
      return res.status(400).json({
        success: false,
        message: 'Ảnh bìa phải là file ảnh'
      });
    }

    // Validate file size (max 10MB for cover photo)
    if (req.file.size > 10 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: 'Ảnh bìa quá lớn. Kích thước tối đa là 10MB'
      });
    }

    // In production, upload to cloud storage and resize to cover photo dimensions
    const mockCoverUrl = `https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=2072&auto=format&fit=crop`;
    
    res.json({
      success: true,
      message: 'Tải ảnh bìa lên thành công',
      url: mockCoverUrl,
      publicId: `cover_${Date.now()}`,
      fileName: req.file.originalname,
      size: req.file.size,
      mimeType: req.file.mimetype
    });

  } catch (error) {
    console.error('Upload cover photo error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi tải ảnh bìa lên'
    });
  }
});

// Error handling middleware for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File quá lớn'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Quá nhiều file'
      });
    }
  }
  
  res.status(400).json({
    success: false,
    message: error.message || 'Lỗi tải file lên'
  });
});

module.exports = router;
