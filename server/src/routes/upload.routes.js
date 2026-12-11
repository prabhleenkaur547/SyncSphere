import { upload } from '../middleware/upload.js';
import { authenticate } from '../middleware/auth.js';
import { Router } from 'express';

const router = Router();

router.post('/', authenticate, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'NoFileUploaded',
      message: 'Please provide a file to upload with field name "file"',
    });
  }

  // Construct accessible asset URL
  const fileUrl = `/uploads/${req.file.filename}`;

  res.status(201).json({
    success: true,
    message: 'File uploaded successfully',
    file: {
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
      url: fileUrl,
    },
  });
});

export default router;
