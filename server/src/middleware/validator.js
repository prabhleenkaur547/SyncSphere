export function validateRegister(req, res, next) {
  const { name, email, password } = req.body || {};
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('Name must be at least 2 characters long');
  }
  if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('A valid email address is required');
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push('Password must be at least 6 characters long');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      error: 'ValidationError',
      message: 'Validation failed on input data',
      errors,
    });
  }

  // Sanitization
  req.body.name = name.trim();
  req.body.email = email.trim().toLowerCase();
  next();
}

export function validateLogin(req, res, next) {
  const { email, password } = req.body || {};
  const errors = [];

  if (!email || typeof email !== 'string') {
    errors.push('Email is required');
  }
  if (!password || typeof password !== 'string') {
    errors.push('Password is required');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      error: 'ValidationError',
      message: 'Email and password are required',
      errors,
    });
  }

  req.body.email = email.trim().toLowerCase();
  next();
}

export function validateCreateDoc(req, res, next) {
  const { title, type } = req.body || {};
  const errors = [];

  if (title !== undefined && (typeof title !== 'string' || title.trim().length === 0)) {
    errors.push('Title cannot be empty');
  }
  if (type !== undefined && !['doc', 'board'].includes(type)) {
    errors.push("Type must be either 'doc' or 'board'");
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      error: 'ValidationError',
      message: 'Invalid document creation parameters',
      errors,
    });
  }

  if (title) req.body.title = title.trim();
  next();
}

export function validateComment(req, res, next) {
  const { body } = req.body || {};
  if (!body || typeof body !== 'string' || body.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'ValidationError',
      message: 'Comment body cannot be empty',
    });
  }
  req.body.body = body.trim();
  next();
}
