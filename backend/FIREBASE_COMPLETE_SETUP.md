# Firebase Integration - Complete Setup & Usage Guide

## ✅ What's Been Set Up

Your backend is now configured to:

### 1. **Automatic Operation Logging**
- ✅ Every API operation is logged to Firebase
- ✅ Every error is logged with stack trace
- ✅ All operations have timestamps and user IDs
- ✅ Sensitive data is automatically redacted

### 2. **Data Persistence**
- ✅ All user data stored in Firebase
- ✅ All orders stored in Firebase
- ✅ All payments tracked in Firebase
- ✅ All subscriptions stored in Firebase
- ✅ All ratings/reviews stored in Firebase

### 3. **Firebase Collections Created**
```
operation_logs          → All API operations with timing
error_logs              → All errors with stack traces
operation_records       → Detailed operation records
users                   → User profiles and data
orders                  → Order information
payments                → Payment transactions
subscriptions           → Subscription data
ratings                 → Reviews and ratings
menus                   → Chef menu items
```

---

## 🚀 How to Use

### Step 1: Verify Service Account Key Path

Make sure in `backend/.env`:
```env
FIREBASE_SERVICE_ACCOUNT_KEY_PATH=./config/firebase-service-account-key.json
```

### Step 2: Start the Server

```bash
cd backend
npm run dev
```

### Step 3: Check Server Output

You should see:
```
🔍 Verifying Firebase Setup...

✅ Service account key found at: ...
✅ Firebase Admin SDK initialized
✅ Firestore connection verified
✅ Firestore write successful
✅ Firestore cleanup successful

✅ Firebase Setup Verified Successfully!

📊 Firebase Collections:
   - operation_logs
   - error_logs
   - operation_records
   - users
   - orders
   - payments
   - subscriptions
   - ratings

🚀 Server running on http://localhost:5000
💾 All operations are being logged to Firebase
```

---

## 📊 Monitoring Firebase Operations

### Check Server Health
```bash
curl http://localhost:5000/api/health
```

Response:
```json
{
  "status": "OK",
  "firebase": {
    "status": "online",
    "message": "Firebase connection healthy"
  },
  "mongodb": "connected"
}
```

### View Recent Operations
```bash
curl http://localhost:5000/api/firebase-debug/operation-logs?limit=10
```

### View Recent Errors
```bash
curl http://localhost:5000/api/firebase-debug/error-logs?limit=10
```

### Test Firebase Connection
```bash
curl -X POST http://localhost:5000/api/firebase-debug/test-firebase
```

### View All Collections Status
```bash
curl http://localhost:5000/api/firebase-debug/firebase-collections
```

---

## 💻 Using Firebase in Your Controllers

### Example: Save User Data

```javascript
const DatabaseHelper = require('../services/databaseHelper');

// In your user registration handler:
await DatabaseHelper.saveUserData(userId, {
  email: user.email,
  displayName: user.displayName,
  phoneNumber: user.phoneNumber,
  role: 'user'
});

// Operation is automatically logged
```

### Example: Create an Order

```javascript
const DatabaseHelper = require('../services/databaseHelper');

const orderId = `ORD-${Date.now()}`;
await DatabaseHelper.saveOrder(orderId, {
  userId,
  chefId,
  items: [...],
  totalPrice: 500,
  status: 'pending'
}, userId);

// Operation logged automatically with userId
```

### Example: Update Order Status

```javascript
await DatabaseHelper.updateOrder(orderId, {
  status: 'delivered'
}, userId);

// Automatically logged with timestamp
```

### Example: Get User Data

```javascript
const user = await DatabaseHelper.getUser(userId);
console.log(user);
```

### Example: Get User Orders

```javascript
const orders = await DatabaseHelper.getUserOrders(userId);
orders.forEach(order => {
  console.log(`Order ${order.orderId}: ${order.status}`);
});
```

### Example: Save Payment

```javascript
const paymentId = await DatabaseHelper.savePaymentRecord({
  orderId,
  amount: 500,
  paymentMethod: 'card',
  transactionId: 'txn_123'
}, userId);
```

### Example: Save Subscription

```javascript
const subscriptionId = await DatabaseHelper.saveSubscription({
  chefId,
  meals: 'breakfast,lunch',
  price: 3000,
  duration: '1 month'
}, userId);
```

### Example: Save Rating

```javascript
const ratingId = await DatabaseHelper.saveRating({
  chefId,
  rating: 5,
  review: 'Excellent service!'
}, userId);
```

---

## 🔍 Operation Examples

### All operations are tracked automatically

```javascript
// When a user registers
// → Logged to: operation_logs (USER_REGISTERED)
// → Saved to: users collection

// When an order is created
// → Logged to: operation_logs (ORDER_CREATED)
// → Saved to: orders collection

// When payment is processed
// → Logged to: operation_logs (PAYMENT_PROCESSED)
// → Saved to: payments collection

// When an error occurs
// → Logged to: error_logs (with full stack trace)
// → Available for debugging
```

---

## 🛡️ Security

### Sensitive Data Protection
These fields are automatically redacted in logs:
- ❌ `password` → `***REDACTED***`
- ❌ `token` → `***REDACTED***`
- ❌ `apiKey` → `***REDACTED***`
- ❌ `credit_card` → `***REDACTED***`
- ❌ Any field with "secret" in name

### Environment Variables
Make sure `.gitignore` includes:
```
backend/.env
backend/config/firebase-service-account-key.json
```

---

## 📝 Logging Levels

### Operation Logs
```javascript
{
  method: "POST",
  path: "/api/orders",
  status: 201,
  duration: 245,  // milliseconds
  userId: "user_123",
  timestamp: "2024-04-22T...",
  body: { ... },
  response: { ... }
}
```

### Error Logs
```javascript
{
  error: "Order not found",
  stack: "...",
  method: "GET",
  path: "/api/orders/ORD-123",
  userId: "user_456",
  timestamp: "2024-04-22T...",
  ip: "192.168.1.1"
}
```

### Operation Records
```javascript
{
  operationType: "ORDER_CREATED",
  data: { orderId, userId },
  userId: "user_123",
  status: "completed",
  timestamp: "2024-04-22T..."
}
```

---

## 🔗 API Endpoints

### Monitoring Endpoints
```
GET  /api/health                            → Server health + Firebase status
GET  /api/firebase-debug/firebase-status    → Firebase connection status
GET  /api/firebase-debug/operation-logs     → Recent operations
GET  /api/firebase-debug/error-logs         → Recent errors
GET  /api/firebase-debug/operation-records  → Detailed operation records
GET  /api/firebase-debug/firebase-collections → Collections status
POST /api/firebase-debug/test-firebase      → Test Firebase connection
```

### Query Parameters
```
?limit=50    → Limit results (default: 50)
?type=PAYMENT_PROCESSED  → Filter by operation type
```

---

## ✅ Verification Checklist

- [ ] Service account key is in `backend/config/firebase-service-account-key.json`
- [ ] `.env` has `FIREBASE_SERVICE_ACCOUNT_KEY_PATH` set correctly
- [ ] Server starts without Firebase errors
- [ ] `GET /api/health` shows Firebase as "online"
- [ ] `POST /api/firebase-debug/test-firebase` succeeds
- [ ] `GET /api/firebase-debug/operation-logs` returns data
- [ ] Firebase Console shows data in collections

---

## 🐛 Troubleshooting

### "Firebase not initialized"
- ✅ Check service account key path in `.env`
- ✅ Verify file exists in `backend/config/`
- ✅ Check for JSON parsing errors in key file

### "Permission denied" in Firestore
- ✅ Go to Firebase Console → Firestore → Rules
- ✅ Update security rules to allow writes
- ✅ Check `FIREBASE_SERVICE_ACCOUNT_KEY_PATH` is correct

### Operations not being logged
- ✅ Check server console for Firebase errors
- ✅ Verify `.env` is loaded (should see on startup)
- ✅ Check Firestore permissions

### Can't see data in Firebase Console
- ✅ Refresh Firestore Database page
- ✅ Check if collection exists (may be created on first write)
- ✅ Verify you're in correct Firebase project

---

## 📚 File Reference

### Services
- `backend/services/databaseHelper.js` → Main Firebase database helper
- `backend/services/firebaseService.js` → Additional Firebase utilities

### Middleware
- `backend/middleware/operationLoggingMiddleware.js` → Logs all operations
- `backend/middleware/firebaseAuthMiddleware.js` → Firebase auth verification

### Routes
- `backend/routes/firebaseDebugRoutes.js` → Debugging & monitoring endpoints

### Examples
- `backend/examples/firebaseControllerExamples.js` → Example implementations

### Utils
- `backend/utils/firebaseSetupVerification.js` → Startup verification

---

## 🚀 Next Steps

1. **Test the Setup**
   ```bash
   cd backend
   npm run dev
   ```

2. **Verify Operations are Logged**
   ```bash
   curl http://localhost:5000/api/firebase-debug/operation-logs
   ```

3. **Check Firebase Console**
   - Open https://console.firebase.google.com
   - Select project "urben-tiffen-hub"
   - Go to Firestore Database
   - See collections: `operation_logs`, `error_logs`, etc.

4. **Start Using in Your Code**
   - Use `DatabaseHelper` in your controllers
   - All operations are now tracked automatically

---

**Everything is set up!** Your system now:
✅ Logs every operation to Firebase
✅ Logs all errors automatically
✅ Stores all data in Firestore
✅ Provides debugging endpoints
✅ Tracks everything with timestamps and user IDs

Start your server and watch the Firebase magic happen! 🎉
