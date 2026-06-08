const Restaurant = require('../models/Restaurant');
const { successResponse, errorResponse } = require('../utils/responseHelper');

// GET /api/restaurants?city=&cuisine=&search=&page=1&limit=10
exports.listRestaurants = async (req, res) => {
  try {
    const { city, cuisine, search, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (city)    filter['address.city'] = new RegExp(`^${city}$`, 'i');
    if (cuisine) filter.cuisine = { $in: [new RegExp(cuisine, 'i')] };
    if (search)  filter.name = new RegExp(search, 'i');

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      Restaurant.find(filter).sort({ rating: -1, createdAt: -1 }).skip(skip).limit(Number(limit)),
      Restaurant.countDocuments(filter),
    ]);

    return successResponse(res, 200, 'Restaurants fetched', {
      restaurants: items,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return errorResponse(res, 500, err.message);
  }
};

// GET /api/restaurants/:id
exports.getRestaurant = async (req, res) => {
  try {
    const r = await Restaurant.findById(req.params.id).populate('owner', 'name email');
    if (!r) return errorResponse(res, 404, 'Restaurant not found');
    return successResponse(res, 200, 'Restaurant fetched', { restaurant: r });
  } catch (err) {
    return errorResponse(res, 500, err.message);
  }
};

// POST /api/restaurants  (restaurant_owner/admin)
exports.createRestaurant = async (req, res) => {
  try {
    const data = { ...req.body, owner: req.user._id };
    const r = await Restaurant.create(data);
    return successResponse(res, 201, 'Restaurant created', { restaurant: r });
  } catch (err) {
    return errorResponse(res, 400, err.message);
  }
};
