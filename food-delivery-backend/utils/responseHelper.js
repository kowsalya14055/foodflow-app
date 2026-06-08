const successResponse = (res, status, message, data = {}) => {
  return res.status(status).json({ success: true, message, data });
};

const errorResponse = (res, status, message, details = null) => {
  const response = { success: false, message };
  if (details) {
    response.details = details;
  }
  return res.status(status).json(response);
};

module.exports = { successResponse, errorResponse };
