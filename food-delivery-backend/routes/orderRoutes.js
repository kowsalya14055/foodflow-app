const express = require('express');
const router = express.Router();
const {
  createOrder,
  getOrder,
  getOrderHistory,
  verifyPayment,
  updateOrderStatus,
  getAllOrders
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  validate,
  createOrderRules,
  verifyPaymentRules
} = require('../middleware/validationMiddleware');

// ─────────────────────────────────────────
// Customer routes (require auth)
// ─────────────────────────────────────────

// Create order with payment initiation
router.post(
  '/orders/create',
  protect,
  createOrderRules,
  validate,
  createOrder
);

// Get single order
router.get(
  '/orders/:id',
  protect,
  getOrder
);

// Get order history
router.get(
  '/orders/history/all',
  protect,
  getOrderHistory
);

// Verify payment
router.post(
  '/orders/verify-payment',
  protect,
  verifyPaymentRules,
  validate,
  verifyPayment
);

// ─────────────────────────────────────────
// Admin/Restaurant routes (require auth + role)
// ─────────────────────────────────────────

// Update order status
router.put(
  '/orders/:id/status',
  protect,
  authorize('admin', 'restaurant_owner'),
  updateOrderStatus
);

// Get all orders (Admin only)
router.get(
  '/orders/all',
  protect,
  authorize('admin'),
  getAllOrders
);

module.exports = router;
