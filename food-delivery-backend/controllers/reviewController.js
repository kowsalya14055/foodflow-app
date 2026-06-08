const Review = require('../models/Review');
const Restaurant = require('../models/Restaurant');
const { successResponse, errorResponse } = require('../utils/responseHelper');

// GET /api/reviews/restaurant/:id
exports.getByRestaurant = async (req, res) => {
  try {
    const restaurantId = req.params.id;
    const reviews = await Review.find({ restaurant: restaurantId })
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    return successResponse(res, 200, 'Reviews fetched', { reviews });
  } catch (err) {
    console.error('Get reviews error:', err);
    return errorResponse(res, 500, 'Failed to fetch reviews', err.message);
  }
};

// POST /api/reviews/restaurant/:id
exports.postReview = async (req, res) => {
  try {
    const restaurantId = req.params.id;
    const userId = req.user._id;
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return errorResponse(res, 400, 'Rating must be between 1 and 5');
    }

    const review = new Review({ restaurant: restaurantId, user: userId, rating, comment });
    await review.save();

    // Recalculate average rating
    const agg = await Review.aggregate([
      { $match: { restaurant: review.restaurant } },
      { $group: { _id: '$restaurant', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]);

    if (agg && agg.length) {
      const { avgRating } = agg[0];
      await Restaurant.findByIdAndUpdate(review.restaurant, { rating: avgRating });
    }

    return successResponse(res, 201, 'Review submitted', { review });
  } catch (err) {
    console.error('Post review error:', err);
    return errorResponse(res, 500, 'Failed to submit review', err.message);
  }
};
