const express = require('express');
const cors    = require('cors');
const dotenv  = require('dotenv');

dotenv.config();

const connectDB                  = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorMiddleware');
const authRoutes                 = require('./routes/authRoutes');
const profileRoutes              = require('./routes/profileRoutes');
const restaurantRoutes           = require('./routes/restaurantRoutes');
const menuRoutes                 = require('./routes/menuRoutes');
const orderRoutes                = require('./routes/orderRoutes');
const reviewRoutes               = require('./routes/reviewRoutes');

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/', (req, res) => {
  res.json({ success: true, message: 'Food Delivery API is running' });
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is healthy', uptime: process.uptime() });
});

app.use('/api/auth',        authRoutes);
app.use('/api/profile',     profileRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/menu',        menuRoutes);
app.use('/api',             orderRoutes);
app.use('/api/reviews',     reviewRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log('Server running on port ' + PORT);
    });
  })
  .catch((err) => {
    console.error('Server startup failed:', err.message);
    process.exit(1);
  });

module.exports = app;
