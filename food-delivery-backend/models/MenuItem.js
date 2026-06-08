const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema(
  {
    restaurant:  { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    name:        { type: String, required: [true, 'Item name is required'], trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500 },
    price:       { type: Number, required: [true, 'Price is required'], min: 0 },
    category:    { type: String, trim: true, default: 'General' },
    image:       { type: String, default: null },
    isVeg:       { type: Boolean, default: true },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MenuItem', menuItemSchema);
