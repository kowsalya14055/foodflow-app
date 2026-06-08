const MenuItem   = require('../models/MenuItem');
const Restaurant = require('../models/Restaurant');
const { successResponse, errorResponse } = require('../utils/responseHelper');

// Helper: ensure caller owns the restaurant (or is admin)
async function assertOwner(req, restaurantId) {
  const r = await Restaurant.findById(restaurantId);
  if (!r) return { ok: false, code: 404, msg: 'Restaurant not found' };
  if (req.user.role !== 'admin' && String(r.owner) !== String(req.user._id)) {
    return { ok: false, code: 403, msg: 'Not authorized for this restaurant' };
  }
  return { ok: true, restaurant: r };
}

// GET /api/restaurants/:restaurantId/menu
exports.getMenu = async (req, res) => {
  try {
    const items = await MenuItem.find({ restaurant: req.params.restaurantId });
    return successResponse(res, 200, 'Menu fetched', { items });
  } catch (err) {
    return errorResponse(res, 500, err.message);
  }
};

// POST /api/restaurants/:restaurantId/add-menu-item
exports.addMenuItem = async (req, res) => {
  try {
    const check = await assertOwner(req, req.params.restaurantId);
    if (!check.ok) return errorResponse(res, check.code, check.msg);

    const item = await MenuItem.create({ ...req.body, restaurant: req.params.restaurantId });
    return successResponse(res, 201, 'Menu item added', { item });
  } catch (err) {
    return errorResponse(res, 400, err.message);
  }
};

// PUT /api/menu/update-menu/:id
exports.updateMenuItem = async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return errorResponse(res, 404, 'Menu item not found');

    const check = await assertOwner(req, item.restaurant);
    if (!check.ok) return errorResponse(res, check.code, check.msg);

    Object.assign(item, req.body);
    await item.save();
    return successResponse(res, 200, 'Menu item updated', { item });
  } catch (err) {
    return errorResponse(res, 400, err.message);
  }
};

// DELETE /api/menu/:id
exports.deleteMenuItem = async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return errorResponse(res, 404, 'Menu item not found');

    const check = await assertOwner(req, item.restaurant);
    if (!check.ok) return errorResponse(res, check.code, check.msg);

    await item.deleteOne();
    return successResponse(res, 200, 'Menu item deleted');
  } catch (err) {
    return errorResponse(res, 500, err.message);
  }
};
