# Firebase Integration - Migration Guide

## Overview

This guide helps you migrate your existing Urban Tiffin Hub application to Firebase without breaking anything.

## Strategy: Parallel Operation

You can run **both MongoDB and Firebase simultaneously** during migration:

```
┌─────────────────────────────────────────┐
│        Current Architecture             │
├─────────────────────────────────────────┤
│  Frontend → API Routes → MongoDB        │
└─────────────────────────────────────────┘

                    ↓ Migration ↓

┌─────────────────────────────────────────┐
│      Parallel Migration Phase           │
├─────────────────────────────────────────┤
│  Frontend → API Routes → MongoDB        │
│              ├─→ Firebase               │
│              └─→ Both (sync data)       │
└─────────────────────────────────────────┘

                    ↓ Final ↓

┌─────────────────────────────────────────┐
│      Firebase Only Architecture         │
├─────────────────────────────────────────┤
│  Frontend → API Routes → Firebase       │
└─────────────────────────────────────────┘
```

## Phase-by-Phase Migration

### Phase 1: Setup (Week 1)
**Goal:** Firebase working alongside MongoDB

1. **Install and Configure**
   ```bash
   cd backend
   npm install firebase-admin
   ```

2. **Create Service Account Key**
   - Firebase Console → Settings → Service Accounts
   - Download JSON → Save to `backend/config/firebase-service-account-key.json`

3. **Set Environment Variables**
   ```bash
   cp backend/.env.example backend/.env
   # Edit .env and fill in FIREBASE_SERVICE_ACCOUNT_KEY_PATH
   ```

4. **Test Firebase Connection**
   - Create a simple test route
   - Verify connection works

### Phase 2: Migrate Authentication (Week 2)
**Goal:** Users can register/login with Firebase

1. **Set up Firebase Auth**
   - Firebase Console → Authentication → Enable Email/Password

2. **Update Register Endpoint**
   ```javascript
   // backend/routes/authRoutes.js
   
   const firebaseService = require('../services/firebaseService');
   
   router.post('/register', async (req, res) => {
     try {
       const { email, password, displayName, role } = req.body;
       
       // Create in Firebase
       const user = await firebaseService.createUser(email, password, {
         displayName,
         role
       });
       
       // Also save to MongoDB (temporary, for backward compatibility)
       await User.create({
         firebaseUID: user.uid,
         email: user.email,
         displayName: user.displayName,
         role
       });
       
       res.json({ success: true, uid: user.uid });
     } catch (error) {
       res.status(500).json({ error: error.message });
     }
   });
   ```

3. **Update Login Endpoint**
   ```javascript
   // Keep API endpoint, but verify token with Firebase
   
   router.post('/login', async (req, res) => {
     try {
       const { email, password } = req.body;
       
       // Frontend will handle Firebase login
       // Backend just needs to generate JWT for API calls
       
       // Or verify Firebase token on backend:
       const decodedToken = await firebaseService.verifyToken(token);
       
       res.json({ success: true, token: decodedToken });
     } catch (error) {
       res.status(500).json({ error: error.message });
     }
   });
   ```

4. **Update Frontend Login Page**
   - Import `firebaseServices.js`
   - Use Firebase Auth instead of API call
   - Keep API for backend services

### Phase 3: Migrate Orders (Week 3-4)
**Goal:** Orders stored in both MongoDB and Firestore

1. **Update Order Creation**
   ```javascript
   // In orderController.js
   
   const firebaseService = require('../services/firebaseService');
   
   exports.createOrder = async (req, res) => {
     try {
       const orderData = req.body;
       
       // Create in Firebase
       const firebaseOrder = await firebaseService.createOrder(orderData);
       
       // Also create in MongoDB (for now)
       const mongoOrder = await Order.create({
         firebaseID: firebaseOrder.id,
         ...orderData
       });
       
       res.json({ success: true, data: mongoOrder });
     } catch (error) {
       res.status(500).json({ error: error.message });
     }
   };
   ```

2. **Update Order Retrieval**
   ```javascript
   // New Firebase-first approach
   
   exports.getUserOrders = async (req, res) => {
     try {
       const userId = req.user.id;
       
       // Try Firebase first
       try {
         const orders = await firebaseService.getUserOrders(userId);
         return res.json({ success: true, data: orders, source: 'firebase' });
       } catch (error) {
         // Fallback to MongoDB
         const orders = await Order.find({ userId });
         return res.json({ success: true, data: orders, source: 'mongodb' });
       }
     } catch (error) {
       res.status(500).json({ error: error.message });
     }
   };
   ```

### Phase 4: Migrate Other Features (Week 5+)
**Goal:** All features working with Firebase

Migrate in this order:
1. ✅ Authentication (Week 2)
2. ✅ Orders (Week 3-4)
3. ⏳ Users/Profiles
4. ⏳ Menus
5. ⏳ Subscriptions
6. ⏳ Ratings
7. ⏳ Payments

Each feature follows same pattern:
- Create Firebase function
- Update backend service
- Keep MongoDB queries as fallback
- Update frontend to use Firebase when ready

### Phase 5: Cleanup (Week 6+)
**Goal:** Remove MongoDB, keep only Firebase

1. **Remove MongoDB Fallbacks**
   ```javascript
   // Delete all MongoDB queries
   // Keep only Firebase calls
   ```

2. **Archive Old Data**
   - Export MongoDB data as backup
   - Verify all data is in Firestore
   - Archive MongoDB

3. **Remove Dependencies**
   ```bash
   npm uninstall mongoose mongodb
   ```

## Example: Complete User Migration

### Before (MongoDB only)
```javascript
// Register
const user = await User.create({ email, password: hashedPassword });

// Login
const user = await User.findOne({ email });
```

### During (Parallel operation)
```javascript
// Register
const firebaseUser = await firebaseService.createUser(email, password, userData);
const mongoUser = await User.create({
  firebaseUID: firebaseUser.uid,
  email
});

// Login - Firebase on frontend, API on backend
// Frontend uses Firebase auth
// Backend verifies token
```

### After (Firebase only)
```javascript
// Register
const firebaseUser = await firebaseService.createUser(email, password, userData);

// Login
const decodedToken = await auth.verifyIdToken(token);
```

## Synchronization Strategy

### Option 1: Frontend-Direct (Recommended)
```javascript
// Frontend directly uses Firebase
// Backend provides additional APIs only

// Register with Firebase from frontend
await registerUser(email, password, userData);

// Backend API is optional
// GET /api/user/:id → reads from Firestore
```

### Option 2: Backend Sync
```javascript
// Frontend calls API as before
// Backend writes to both Firebase and MongoDB

POST /api/register
  ├→ Write to Firebase
  ├→ Write to MongoDB
  └→ Return success/error

// Gradually remove MongoDB writes
```

### Option 3: Event-Based Sync
```javascript
// Use Firebase Functions to sync
// When data is written to Firebase
// Cloud Function syncs to MongoDB (or vice versa)

// Firebase Function triggered on /orders/{orderId} write
```

## Checklist for Each Feature Migration

For each feature (Auth, Orders, Users, etc.):

- [ ] Create Firebase service functions
- [ ] Create backend middleware/utilities
- [ ] Update backend routes to accept both sources
- [ ] Update frontend to use Firebase functions
- [ ] Set up data sync (dual-write or fallback)
- [ ] Test with real data
- [ ] Remove MongoDB operations
- [ ] Clean up unused code

## Testing During Migration

### Unit Tests
```javascript
// Test Firebase functions
describe('Firebase Service', () => {
  test('createUser should create user in Firebase', async () => {
    const user = await firebaseService.createUser(email, password, data);
    expect(user.uid).toBeDefined();
  });
});
```

### Integration Tests
```javascript
// Test API with Firebase backend
describe('User API', () => {
  test('POST /api/register should create user', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({ email, password });
    
    expect(res.status).toBe(201);
    expect(res.body.uid).toBeDefined();
  });
});
```

### Manual Testing
- [ ] Register new user
- [ ] Login with new user
- [ ] Create order
- [ ] Update profile
- [ ] Check data in Firebase Console
- [ ] Verify data consistency

## Handling Data Migration

### Export MongoDB Data
```bash
# Export all collections
mongoexport --db urban-tiffin-hub --collection users --out users.json
mongoexport --db urban-tiffin-hub --collection orders --out orders.json
```

### Import to Firestore
```javascript
// Script to import MongoDB data to Firestore
const data = require('./users.json');

for (const user of data) {
  await db.collection('users').doc(user._id.toString()).set({
    ...user,
    mongoID: user._id.toString()
  });
}
```

## Rollback Plan

If something goes wrong:

1. **Immediate:** Fall back to MongoDB
   - Routes can check `try Firebase, catch use MongoDB`
   - Frontend can fall back to API calls

2. **Short term:** Keep both systems
   - Sync Firebase back to MongoDB if needed
   - Use Firebase as read-only cache

3. **Long term:** Fix and resume migration

```javascript
// Safe fallback pattern
async function getUser(userId) {
  try {
    // Try Firebase
    return await firebaseService.getUserProfile(userId);
  } catch (error) {
    console.warn('Firebase error, using MongoDB:', error);
    // Fallback to MongoDB
    return await User.findById(userId);
  }
}
```

## Performance Considerations

### Firestore is optimized for:
- ✅ Real-time data sync
- ✅ Automatic scaling
- ✅ Complex queries
- ✅ Offline support

### MongoDB was good for:
- ✅ Relational data (if needed)
- ✅ Aggregation pipelines
- ✅ Complex transactions

### Optimization during migration:
- Index frequently queried fields in Firestore
- Batch writes to Firestore
- Use Firestore caching
- Minimize API calls

## Timeline Example

```
Week 1: Setup Firebase, test connection
Week 2: Migrate authentication
Week 3: Migrate orders (first half)
Week 4: Migrate orders (second half), test thoroughly
Week 5: Migrate users/profiles
Week 6: Migrate menus and subscriptions
Week 7: Migrate ratings and payments
Week 8: Clean up, remove MongoDB, optimize
Week 9: Monitor in production, handle issues
```

## Support During Migration

- Keep FIREBASE_INTEGRATION.md open
- Check firebaseServices.js for available functions
- Use Firebase Console to verify data
- Monitor both systems during transition

## Success Criteria

✅ Migration complete when:
- [ ] All new data writes to Firebase
- [ ] All new reads from Firebase
- [ ] MongoDB contains no new data
- [ ] All features working with Firebase
- [ ] Performance is good or better
- [ ] Team is comfortable with Firebase
- [ ] Documentation updated

---

**Start:** Go to FIREBASE_SETUP_CHECKLIST.md for next steps

**Questions:** Check FIREBASE_INTEGRATION.md for details
