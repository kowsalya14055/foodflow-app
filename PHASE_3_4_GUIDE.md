# FoodFlow - Frontend & Backend Integration Guide

This guide explains the complete setup of Phase 3 (Backend) and Phase 4 (Frontend) of the Food Delivery Application.

## 📁 Project Structure

```
food-delivery/
├── food-delivery-backend/     # Phase 3: Backend API
│   ├── models/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   └── utils/
└── food-delivery-frontend/    # Phase 4: React Frontend
    ├── src/
    │   ├── api/               # API configuration & services
    │   ├── components/        # Reusable components
    │   ├── pages/            # Page components
    │   ├── context/          # Auth & Cart context
    │   ├── hooks/            # Custom hooks
    │   ├── data/             # Mock data
    │   └── App.js            # Main routing
```

---

## 🚀 Getting Started

### Backend Setup (Phase 3)

```bash
cd food-delivery-backend

# Install dependencies (Razorpay already installed)
npm install

# Start development server
npm run dev
```

**Environment Variables (.env):**

```
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/food-delivery
JWT_SECRET=YourStrongSecretKeyHere123!
RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_ID
RAZORPAY_KEY_SECRET=YOUR_KEY_SECRET
CLIENT_URL=http://localhost:3000
```

### Frontend Setup (Phase 4)

```bash
cd food-delivery-frontend

# Install dependencies (already done)
npm install

# Start development server
npm start
```

The frontend will open at `http://localhost:3000`

---

## 📊 Phase 3: Backend APIs (Completed ✅)

### Order Endpoints

| Method | Endpoint                     | Description            | Auth Required       |
| ------ | ---------------------------- | ---------------------- | ------------------- |
| POST   | `/api/orders/create`         | Create new order       | ✅ Customer         |
| GET    | `/api/orders/:id`            | Get order details      | ✅ Owner/Admin      |
| GET    | `/api/orders/history/all`    | Get user's orders      | ✅ Customer         |
| POST   | `/api/orders/verify-payment` | Verify payment         | ✅ Customer         |
| PUT    | `/api/orders/:id/status`     | Update order status    | ✅ Admin/Restaurant |
| GET    | `/api/orders/all`            | Get all orders (Admin) | ✅ Admin            |

### Key Features Implemented

✅ **Order Creation with Razorpay Integration**

- Items validation
- Price calculation
- Razorpay order generation

✅ **Payment Verification**

- Signature verification for security
- Order status update

✅ **Order Tracking**

- Get single order details
- Order history with pagination
- Status filtering

✅ **Validation Middleware**

- Express-validator integration
- Comprehensive validation rules

---

## 🎨 Phase 4: Frontend Development (Ready for API Integration)

### Current Architecture

**Using Mock Data:**

- All pages display mock data from `/src/data/mockData.js`
- No real API calls yet
- Perfect for UI development

### Pages Implemented

| Page              | Route             | Status   | Features                                   |
| ----------------- | ----------------- | -------- | ------------------------------------------ |
| Home              | `/`               | ✅ Ready | Restaurant listing, cuisine filter, search |
| Restaurant Detail | `/restaurant/:id` | ✅ Ready | Menu items, category filter                |
| Cart              | `/cart`           | ✅ Ready | Add/remove items, cart summary             |
| Orders            | `/orders`         | ✅ Ready | Order history, status tracking             |
| Login             | `/login`          | ✅ Ready | Mock authentication                        |
| Signup            | `/signup`         | ✅ Ready | Mock registration                          |
| Admin Dashboard   | `/admin`          | ✅ Ready | Orders, users, restaurants management      |

### Components Built

- ✅ Header (Navigation with auth)
- ✅ Footer
- ✅ RestaurantCard
- ✅ MenuItemCard
- ✅ Loading spinner
- ✅ Error handler

### Context & State Management

- ✅ **AuthContext**: User authentication & profile
- ✅ **CartContext**: Shopping cart management
- ✅ **Custom Hooks**: useAuth(), useCart()

---

## 🔄 Switching from Mock Data to Live APIs

### Step 1: Backend Ready Confirmation

Before integrating, ensure backend endpoints are working:

```bash
# Test backend health
curl http://localhost:5000/api/health

# Response should be:
# {"success": true, "message": "Server is healthy", "uptime": ...}
```

### Step 2: Update API Configuration

File: `src/api/api.js`

**Current (Mock - Example):**

```javascript
export const restaurantAPI = {
  getAll: (page = 1, limit = 10) =>
    axiosInstance.get(`/restaurants?page=${page}&limit=${limit}`),
};
```

**Live API calls are already configured!** Just use them:

```javascript
// This already works with real backend once it's running
const response = await restaurantAPI.getAll();
```

### Step 3: Replace Mock Data with API Calls

**Example: Home.js - Converting from Mock to Live**

**Current (Mock):**

```javascript
useEffect(() => {
  // Simulate API call
  setTimeout(() => {
    setRestaurants(mockRestaurants);
    setFilteredRestaurants(mockRestaurants);
    setLoading(false);
  }, 500);
}, []);
```

**Switch to Live API:**

```javascript
import { restaurantAPI } from "../api/api";

useEffect(() => {
  const fetchRestaurants = async () => {
    try {
      const response = await restaurantAPI.getAll();
      setRestaurants(response.data.data.restaurants);
      setFilteredRestaurants(response.data.data.restaurants);
    } catch (error) {
      console.error("Error fetching restaurants:", error);
    } finally {
      setLoading(false);
    }
  };
  fetchRestaurants();
}, []);
```

### Step 4: Handle Authentication

**Login Integration:**

```javascript
import { authAPI } from "../api/api";
import { useAuth } from "../hooks/useContexts";

const { login } = useAuth();

const handleLogin = async (email, password) => {
  try {
    const response = await authAPI.login({ identifier: email, password });
    const { token, user } = response.data.data;
    login(user, token);
    navigate("/");
  } catch (error) {
    alert(error.response.data.message);
  }
};
```

### Step 5: Order Integration Example

**Cart.js - Place Order:**

```javascript
import { orderAPI } from "../api/api";

const handleCheckout = async () => {
  try {
    const orderData = {
      items: cart.map((item) => ({
        menuId: item._id,
        quantity: item.quantity,
      })),
      totalPrice: totalAmount,
      deliveryAddress,
    };

    const response = await orderAPI.create(orderData);
    const { razorpayOrderId, key } = response.data.data;

    // Initialize Razorpay
    const options = {
      key: key,
      amount: totalAmount * 100,
      currency: "INR",
      order_id: razorpayOrderId,
      handler: (response) => {
        verifyPayment(response);
      },
    };

    const razorpay = new window.Razorpay(options);
    razorpay.open();
  } catch (error) {
    alert("Failed to place order: " + error.message);
  }
};
```

### Step 6: Razorpay Integration

Add Razorpay script to `public/index.html`:

```html
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
```

---

## 🧪 Testing Checklist

### Backend Testing

- [ ] Start MongoDB server
- [ ] Start backend server (npm run dev)
- [ ] Test health endpoint
- [ ] Test order creation
- [ ] Test payment verification
- [ ] Test order retrieval

### Frontend Testing with Mock Data

- [ ] Home page loads restaurants
- [ ] Search and filter work
- [ ] Restaurant detail loads menu
- [ ] Cart add/remove works
- [ ] Order history displays
- [ ] Admin dashboard shows stats

### Frontend Integration Testing

- [ ] Login with backend auth
- [ ] Create order via API
- [ ] Verify payment
- [ ] Fetch real orders
- [ ] Admin endpoints work

---

## 📝 Migration Timeline

### Phase 1: UI Complete with Mocks (Current)

- All pages display mock data
- User experience finalized
- Ready for API swap

### Phase 2: API Integration (Next)

- Replace mock data in Home.js
- Add real authentication
- Integrate order creation
- Implement payment flow

### Phase 3: Admin Features

- Real-time order management
- User management
- Restaurant analytics

---

## 🔐 API Authentication

All API requests automatically include JWT token:

```javascript
// Automatically added by axios interceptor in src/api/axiosInstance.js
Authorization: Bearer {token}
```

Token is stored in localStorage after login.

---

## 📞 API Response Format

### Success Response

```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
```

### Error Response

```json
{
  "success": false,
  "message": "Error message",
  "details": { ... }  // optional
}
```

---

## ⚠️ Common Issues & Solutions

### CORS Errors

**Solution:** Ensure backend `.env` has correct `CLIENT_URL`:

```
CLIENT_URL=http://localhost:3000
```

### Authentication Errors (401)

**Solution:** Clear localStorage and login again:

```javascript
localStorage.clear();
// Reload page
```

### Razorpay Not Initializing

**Solution:** Ensure script is loaded in `public/index.html` and key is correct

### MongoDB Connection Failed

**Solution:** Start MongoDB:

```bash
# Windows
mongod

# Or use MongoDB Atlas connection string
```

---

## 🚀 Deployment Checklist

- [ ] Update API_BASE_URL in .env for production
- [ ] Update Razorpay to live keys
- [ ] Set JWT_SECRET to strong random string
- [ ] Enable HTTPS
- [ ] Update CORS origin to production URL
- [ ] Minify and optimize bundle
- [ ] Test all APIs in production

---

## 📚 Useful Commands

```bash
# Backend
npm run dev          # Start with nodemon
npm start            # Start production

# Frontend
npm start            # Start dev server
npm run build        # Build for production
npm test             # Run tests
npm run eject        # Eject from CRA (not reversible)
```

---

## 🎯 Next Steps

1. **Confirm Backend is Running** - Test health endpoint
2. **Start Frontend** - npm start in frontend folder
3. **Test with Mock Data** - Ensure UI works perfectly
4. **Gradually Replace Mocks** - Page by page
5. **Add Razorpay** - Once payment endpoints work
6. **Final Testing** - End-to-end testing

---

**Phase 3 & 4 Status: ✅ COMPLETE AND READY**

For questions or issues, refer to the API documentation in backend or component comments in frontend.
