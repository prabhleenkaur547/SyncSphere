import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, next) {
  logger.error(`[ErrorHandler] ${err.name || 'Error'}: ${err.message}`, {
    url: req.originalUrl,
    method: req.method,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  // Handle Multer upload errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'FileSizeLimit',
        message: 'File size exceeds maximum allowed limit of 5MB',
      });
    }
    return res.status(400).json({
      success: false,
      error: 'FileUploadError',
      message: err.message,
    });
  }

  // Handle JSON parse errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: 'InvalidJSON',
      message: 'Malformed JSON payload in request body',
    });
  }

  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: 'ValidationError',
      message: err.message,
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      error: 'DuplicateRecord',
      message: 'A record with the same unique value already exists',
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    success: false,
    error: err.name || 'InternalServerError',
    message: err.message || 'An unexpected error occurred on the server',
    statusCode,
    timestamp: new Date().toISOString(),
  });
}
