const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const { successResponse, errorResponse } = require('../utils/responseHelper');
const crypto = require('crypto');

// Razorpay instance
const Razorpay = require('razorpay');
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// ─────────────────────────────────────────
// 1. POST /create-order → Order placement
// ─────────────────────────────────────────
exports.createOrder = async (req, res) => {
  try {
    const { items, totalPrice, deliveryAddress } = req.body;
    const userId = req.user._id;

    // Validate items exist and are available
    const menuIds = items.map(item => item.menuId);
    const menuItems = await MenuItem.find({ _id: { $in: menuIds } });

    if (menuItems.length !== items.length) {
      return errorResponse(res, 404, 'One or more menu items not found');
    }

    // Check if all items are available
    const unavailable = menuItems.filter(item => !item.isAvailable);
    if (unavailable.length > 0) {
      return errorResponse(res, 400, `Item(s) ${unavailable.map(i => i.name).join(', ')} are not available`);
    }

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(totalPrice * 100), // rupees → paise
      currency: 'INR',
      receipt: `order_${Date.now()}`,
      notes: {
        userId: userId.toString(),
        itemCount: items.length
      }
    });

    // Create order in MongoDB
    const newOrder = new Order({
      userId,
      items,
      totalPrice,
      deliveryAddress,
      orderStatus: 'Pending',
      razorpayOrderId: razorpayOrder.id
    });

    await newOrder.save();

    // Populate menu items info
    await newOrder.populate('items.menuId', 'name price');

    return successResponse(res, 201, 'Order created successfully. Proceed to payment.', {
      order: newOrder,
      razorpayOrderId: razorpayOrder.id,
      key: process.env.RAZORPAY_KEY_ID
    });

  } catch (err) {
    console.error('Create order error:', err);
    return errorResponse(res, 500, 'Failed to create order', err.message);
  }
};

// ─────────────────────────────────────────
// 2. GET /order/:id → Fetch single order
// ─────────────────────────────────────────
exports.getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('userId', 'name email mobile')
      .populate('items.menuId', 'name price image restaurant');

    if (!order) {
      return errorResponse(res, 404, 'Order not found');
    }

    // Security: Only owner or admin can view
    if (order.userId._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return errorResponse(res, 403, 'Unauthorized access to this order');
    }

    return successResponse(res, 200, 'Order fetched successfully', { order });

  } catch (err) {
    console.error('Get order error:', err);
    return errorResponse(res, 500, 'Failed to fetch order', err.message);
  }
};

// ─────────────────────────────────────────
// 3. GET /order-history → User's past orders
// ─────────────────────────────────────────
exports.getOrderHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    let filter = { userId: req.user._id };
    if (status) {
      filter.orderStatus = status;
    }

    const orders = await Order.find(filter)
      .populate('items.menuId', 'name price image')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Order.countDocuments(filter);

    return successResponse(res, 200, 'Order history fetched successfully', {
      orders,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });

  } catch (err) {
    console.error('Get order history error:', err);
    return errorResponse(res, 500, 'Failed to fetch order history', err.message);
  }
};

// ─────────────────────────────────────────
// 4. POST /verify-payment → Confirm payment
// ─────────────────────────────────────────
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    // Verify signature for security
    const body = razorpayOrderId + '|' + razorpayPaymentId;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSignature !== razorpaySignature) {
      return errorResponse(res, 400, 'Payment signature verification failed');
    }

    // Update order status
    const order = await Order.findOneAndUpdate(
      { razorpayOrderId },
      {
        orderStatus: 'Paid',
        razorpayPaymentId,
        paymentVerifiedAt: new Date()
      },
      { new: true }
    ).populate('items.menuId', 'name price');

    if (!order) {
      return errorResponse(res, 404, 'Order not found');
    }

    return successResponse(res, 200, 'Payment verified successfully', { order });

  } catch (err) {
    console.error('Verify payment error:', err);
    return errorResponse(res, 500, 'Payment verification failed', err.message);
  }
};

// ─────────────────────────────────────────
// 5. PUT /order/:id/status → Update order status (Admin/Restaurant)
// ─────────────────────────────────────────
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'OutForDelivery', 'Delivered', 'Cancelled'];

    if (!validStatuses.includes(status)) {
      return errorResponse(res, 400, `Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        orderStatus: status,
        updatedAt: new Date()
      },
      { new: true }
    ).populate('items.menuId', 'name price');

    if (!order) {
      return errorResponse(res, 404, 'Order not found');
    }

    return successResponse(res, 200, `Order status updated to ${status}`, { order });

  } catch (err) {
    console.error('Update order status error:', err);
    return errorResponse(res, 500, 'Failed to update order status', err.message);
  }
};

// ─────────────────────────────────────────
// 6. GET /all-orders → Admin: Fetch all orders
// ─────────────────────────────────────────
exports.getAllOrders = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, userId } = req.query;
    const skip = (page - 1) * limit;

    let filter = {};
    if (status) filter.orderStatus = status;
    if (userId) filter.userId = userId;

    const orders = await Order.find(filter)
      .populate('userId', 'name email mobile')
      .populate('items.menuId', 'name price')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Order.countDocuments(filter);

    return successResponse(res, 200, 'All orders fetched', {
      orders,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });

  } catch (err) {
    console.error('Get all orders error:', err);
    return errorResponse(res, 500, 'Failed to fetch orders', err.message);
  }
};