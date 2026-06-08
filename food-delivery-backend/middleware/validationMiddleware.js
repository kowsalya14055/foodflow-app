const { body, validationResult } = require('express-validator');
const { errorResponse } = require('../utils/responseHelper');

/**
 * Process validation results — call this at the START of any route
 * that uses express-validator chains below.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return errorResponse(res, 422, 'Validation failed', formatted);
  }
  next();
};

// ─── Register validation rules ────────────────────────────────────────────────
const registerRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),

  body('mobile')
    .trim()
    .notEmpty().withMessage('Mobile number is required')
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number'),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),

  body('confirmPassword')
    .notEmpty().withMessage('Confirm password is required')
    .custom((value, { req }) => {
      if (value !== req.body.password) throw new Error('Passwords do not match');
      return true;
    }),

  body('role')
    .optional()
    .isIn(['customer', 'restaurant_owner', 'admin'])
    .withMessage('Role must be customer, restaurant_owner, or admin'),
];

// ─── Login validation rules ───────────────────────────────────────────────────
const loginRules = [
  body('identifier')
    .trim()
    .notEmpty()
    .withMessage('Email or mobile number is required'),

  body('password')
    .notEmpty().withMessage('Password is required'),
];

// ─── Change password rules ────────────────────────────────────────────────────
const changePasswordRules = [
  body('currentPassword')
    .notEmpty().withMessage('Current password is required'),

  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase, one lowercase, and one number')
    .custom((value, { req }) => {
      if (value === req.body.currentPassword) throw new Error('New password must differ from current password');
      return true;
    }),

  body('confirmNewPassword')
    .notEmpty().withMessage('Confirm new password is required')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) throw new Error('Passwords do not match');
      return true;
    }),
];

// ─── Update profile rules ─────────────────────────────────────────────────────
const updateProfileRules = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters'),

  body('mobile')
    .optional()
    .trim()
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number'),

  body('address.street').optional().trim(),
  body('address.city').optional().trim(),
  body('address.state').optional().trim(),
  body('address.pincode')
    .optional()
    .trim()
    .matches(/^\d{6}$/).withMessage('Pincode must be 6 digits'),
];

// ─── Create order validation rules ────────────────────────────────────────────
const createOrderRules = [
  body('items')
    .isArray({ min: 1 }).withMessage('Items must be a non-empty array'),

  body('items.*.menuId')
    .notEmpty().withMessage('MenuItem ID is required for each item'),

  body('items.*.quantity')
    .isInt({ min: 1 }).withMessage('Quantity must be at least 1'),

  body('totalPrice')
    .isFloat({ min: 1 }).withMessage('Total price must be greater than 0'),

  body('deliveryAddress')
    .optional()
    .trim()
    .notEmpty().withMessage('Delivery address cannot be empty if provided'),
];

// ─── Verify payment validation rules ──────────────────────────────────────────
const verifyPaymentRules = [
  body('razorpayOrderId')
    .notEmpty().withMessage('Razorpay Order ID is required'),

  body('razorpayPaymentId')
    .notEmpty().withMessage('Razorpay Payment ID is required'),

  body('razorpaySignature')
    .notEmpty().withMessage('Razorpay Signature is required for security verification'),
];

module.exports = {
  validate,
  registerRules,
  loginRules,
  changePasswordRules,
  updateProfileRules,
  createOrderRules,
  verifyPaymentRules,
};