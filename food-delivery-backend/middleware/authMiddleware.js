const { verifyToken } = require('../utils/jwtHelper');
const { errorResponse } = require('../utils/responseHelper');
const User = require('../models/User');

/**
 * Protect routes - verify JWT token
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Check Authorization header (Bearer token)
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return errorResponse(res, 401, 'Access denied. No token provided. Please log in.');
    }

    // Verify token
    const decoded = verifyToken(token);

    // Fetch user from DB (ensures user still exists and is active)
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return errorResponse(res, 401, 'User belonging to this token no longer exists.');
    }
    if (!user.isActive) {
      return errorResponse(res, 401, 'Your account has been deactivated. Please contact support.');
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return errorResponse(res, 401, 'Invalid token. Please log in again.');
    }
    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, 401, 'Token expired. Please log in again.');
    }
    return errorResponse(res, 500, 'Authentication error.');
  }
};

/**
 * Authorize specific roles
 * Usage: authorize('admin', 'restaurant_owner')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return errorResponse(
        res,
        403,
        `Access denied. Role '${req.user.role}' is not authorized for this resource.`
      );
    }
    next();
  };
};

module.exports = { protect, authorize };