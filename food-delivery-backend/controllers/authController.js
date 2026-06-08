const User = require('../models/User');
const { generateToken } = require('../utils/jwtHelper');
const { successResponse, errorResponse } = require('../utils/responseHelper');

// ─── @route   POST /api/auth/register ────────────────────────────────────────
// ─── @access  Public ──────────────────────────────────────────────────────────
const register = async (req, res) => {
  try {
    const { name, email, mobile, password, role } = req.body;

    // Check for duplicate email
    const emailExists = await User.findOne({ email: email.toLowerCase() });
    if (emailExists) {
      return errorResponse(res, 409, 'An account with this email already exists.');
    }

    // Check for duplicate mobile
    const mobileExists = await User.findOne({ mobile });
    if (mobileExists) {
      return errorResponse(res, 409, 'An account with this mobile number already exists.');
    }

    // Create user (password is hashed via pre-save hook in model)
    const user = await User.create({ name, email, mobile, password, role: role || 'customer' });

    // Generate JWT
    const token = generateToken(user._id, user.role);

    return successResponse(res, 201, 'Registration successful', {
      token,
      user: {
        id:           user._id,
        name:         user.name,
        email:        user.email,
        mobile:       user.mobile,
        role:         user.role,
        profileImage: user.profileImage,
        address:      user.address,
        createdAt:    user.createdAt,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    return errorResponse(res, 500, 'Registration failed. Please try again.');
  }
};

// ─── @route   POST /api/auth/login ───────────────────────────────────────────
// ─── @access  Public ──────────────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    // Determine if identifier is email or mobile
    const isEmail  = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(identifier);
    const isMobile = /^[6-9]\d{9}$/.test(identifier);

    if (!isEmail && !isMobile) {
      return errorResponse(res, 400, 'Identifier must be a valid email or 10-digit mobile number.');
    }

    const query = isEmail ? { email: identifier.toLowerCase() } : { mobile: identifier };

    // Fetch user WITH password (select: false in schema means we must explicitly request it)
    const user = await User.findOne(query).select('+password');
    if (!user) {
      return errorResponse(res, 401, 'Invalid credentials.');
    }

    if (!user.isActive) {
      return errorResponse(res, 401, 'Account is deactivated. Please contact support.');
    }

    // Verify password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return errorResponse(res, 401, 'Invalid credentials.');
    }

    // Generate JWT
    const token = generateToken(user._id, user.role);

    return successResponse(res, 200, 'Login successful', {
      token,
      user: {
        id:           user._id,
        name:         user.name,
        email:        user.email,
        mobile:       user.mobile,
        role:         user.role,
        profileImage: user.profileImage,
        address:      user.address,
        createdAt:    user.createdAt,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return errorResponse(res, 500, 'Login failed. Please try again.');
  }
};

// ─── @route   POST /api/auth/logout ──────────────────────────────────────────
// ─── @access  Private ─────────────────────────────────────────────────────────
// NOTE: JWT is stateless. True logout is handled client-side by deleting the token.
// For server-side invalidation, implement a token blacklist (Redis recommended).
const logout = async (req, res) => {
  try {
    // Inform client to clear token
    return successResponse(res, 200, 'Logged out successfully. Please remove the token from client storage.', {
      instructions: 'Delete the JWT token from localStorage / sessionStorage / cookies on the client side.',
    });
  } catch (error) {
    return errorResponse(res, 500, 'Logout failed.');
  }
};

module.exports = { register, login, logout };