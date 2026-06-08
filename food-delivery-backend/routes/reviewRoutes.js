const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

// Public: fetch reviews for a restaurant
router.get('/restaurant/:id', reviewController.getByRestaurant);

// Authenticated: post a review for a restaurant
router.post('/restaurant/:id', protect, reviewController.postReview);

module.exports = router;
