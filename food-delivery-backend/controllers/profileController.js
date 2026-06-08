const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/responseHelper');

// ─── @route   GET /api/profile ────────────────────────────────────────────────
// ─── @access  Private ─────────────────────────────────────────────────────────
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return errorResponse(res, 404, 'User not found.');

    return successResponse(res, 200, 'Profile fetched successfully', { user });
  } catch (error) {
    console.error('Get profile error:', error);
    return errorResponse(res, 500, 'Failed to fetch profile.');
  }
};

// ─── @route   PUT /api/profile ────────────────────────────────────────────────
// ─── @access  Private ─────────────────────────────────────────────────────────
const updateProfile = async (req, res) => {
  try {
    const { name, mobile, profileImage, address } = req.body;

    // Check mobile uniqueness if being updated
    if (mobile && mobile !== req.user.mobile) {
      const mobileExists = await User.findOne({ mobile, _id: { $ne: req.user._id } });
      if (mobileExists) {
        return errorResponse(res, 409, 'Mobile number is already in use by another account.');
      }
    }

    const updateFields = {};
    if (name)         updateFields.name         = name;
    if (mobile)       updateFields.mobile       = mobile;
    if (profileImage) updateFields.profileImage = profileImage;
    if (address)      updateFields.address      = address;

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    return successResponse(res, 200, 'Profile updated successfully', { user: updatedUser });
  } catch (error) {
    console.error('Update profile error:', error);
    return errorResponse(res, 500, 'Failed to update profile.');
  }
};

// ─── @route   PUT /api/profile/change-password ───────────────────────────────
// ─── @access  Private ─────────────────────────────────────────────────────────
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Fetch user with password
    const user = await User.findById(req.user._id).select('+password');
    if (!user) return errorResponse(res, 404, 'User not found.');

    // Verify current password
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return errorResponse(res, 401, 'Current password is incorrect.');
    }

    // Assign new password (pre-save hook will hash it)
    user.password = newPassword;
    await user.save();

    return successResponse(res, 200, 'Password changed successfully. Please log in again with your new password.');
  } catch (error) {
    console.error('Change password error:', error);
    return errorResponse(res, 500, 'Failed to change password.');
  }
};

module.exports = { getProfile, updateProfile, changePassword };