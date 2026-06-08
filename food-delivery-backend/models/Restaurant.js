const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema(
  {
    name:        { type: String, required: [true, 'Restaurant name is required'], trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500 },
    cuisine:     { type: [String], default: [] },
    address: {
      street:  { type: String, trim: true },
      city:    { type: String, trim: true, required: true },
      state:   { type: String, trim: true },
      pincode: { type: String, trim: true },
    },
    phone:       { type: String, trim: true, match: [/^[6-9]\d{9}$/, 'Invalid phone'] },
    image:       { type: String, default: null },
    rating:      { type: Number, default: 0, min: 0, max: 5 },
    isOpen:      { type: Boolean, default: true },
    owner:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Restaurant', restaurantSchema);
