# Firebase Integration Setup

This document explains how to set up and use Firebase with Urban Tiffin Hub.

## Installation Steps

### 1. Install Firebase Dependencies

#### Backend (Node.js)
```bash
cd backend
npm install firebase-admin dotenv
```

#### Frontend (Browser)
No installation needed! We use Firebase CDN links in the SDK.

### 2. Get Firebase Service Account Key

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **urben-tiffen-hub**
3. Click **⚙️ Project Settings** (gear icon)
4. Go to **Service Accounts** tab
5. Click **Generate New Private Key**
6. Save the JSON file as `firebase-service-account-key.json`
7. Place it in the `backend/config/` directory

⚠️ **IMPORTANT**: Never commit this file to git! It contains sensitive credentials.

### 3. Set Environment Variables

Create `.env` file in the `backend/` directory:

```env
# Firebase Configuration
FIREBASE_SERVICE_ACCOUNT_KEY_PATH=./config/firebase-service-account-key.json

# Server Configuration
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# Database (if still using MongoDB for some services)
MONGODB_URI=mongodb://localhost:27017/urban-tiffin-hub

# JWT
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=7d

# Other configs...
```

### 4. Update Backend Server

The `server.js` should initialize Firebase Admin SDK:

```javascript
require('dotenv').config();
const { admin, db, auth } = require('./config/firebase');
// ... rest of your code
```

## File Structure

```
project/
├── firebase.js                    # Frontend Firebase config (modular SDK)
├── firebaseServices.js            # Frontend Firebase utility functions
├── backend/
│   ├── config/
│   │   ├── firebase.js           # Backend Firebase Admin SDK setup
│   │   └── firebase-service-account-key.json  # Service account (don't commit!)
│   ├── services/
│   │   └── firebaseService.js    # Backend Firebase utility functions
│   └── routes/
│       └── ...                    # Your API routes
└── .env                           # Environment variables (don't commit!)
```

## Frontend Usage

### Import Firebase Services

In your HTML files, import the services module:

```html
<script type="module">
  import {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
    getUserProfile,
    updateUserProfile,
    watchAuthState,
    createDocument,
    queryDocuments,
    uploadFile
  } from './firebaseServices.js';

  // Use the functions...
</script>
```

### Example: User Registration

```javascript
import { registerUser } from './firebaseServices.js';

async function handleRegister(email, password, displayName, role) {
  try {
    const user = await registerUser(email, password, {
      displayName,
      role, // 'user', 'homechef', or 'admin'
      phoneNumber: '+91...'
    });

    alert('Registration successful!');
    // Redirect to login or dashboard
  } catch (error) {
    alert('Registration failed: ' + error.message);
  }
}
```

### Example: User Login

```javascript
import { loginUser, getCurrentUser } from './firebaseServices.js';

async function handleLogin(email, password) {
  try {
    const user = await loginUser(email, password);
    console.log('Logged in:', user.email);
    
    // Get user profile
    const profile = await getUserProfile(user.uid);
    console.log('User role:', profile.role);
    
    // Redirect based on role
    if (profile.role === 'admin') {
      window.location.href = 'admin.html';
    } else if (profile.role === 'homechef') {
      window.location.href = 'homechef.html';
    } else {
      window.location.href = 'welcome.html';
    }
  } catch (error) {
    alert('Login failed: ' + error.message);
  }
}
```

### Example: Create an Order

```javascript
import { createDocument, getCurrentUser } from './firebaseServices.js';

async function createOrder(items, totalPrice, chefId) {
  try {
    const user = await getCurrentUser();
    
    const orderId = await createDocument('orders', {
      userId: user.uid,
      chefId,
      items,
      totalPrice,
      status: 'pending',
      deliveryAddress: {
        street: '...',
        city: '...',
        zipcode: '...'
      }
    });

    alert('Order created: ' + orderId);
  } catch (error) {
    alert('Failed to create order: ' + error.message);
  }
}
```

### Example: Watch Real-time User Profile

```javascript
import { watchAuthState, watchDocument } from './firebaseServices.js';

watchAuthState((user) => {
  if (user) {
    // Watch user's profile for changes
    watchDocument('users', user.uid, (updatedProfile) => {
      console.log('User profile updated:', updatedProfile);
      // Update UI with new data
    });
  }
});
```

### Example: Query Home Chefs

```javascript
import { queryDocuments } from './firebaseServices.js';

async function loadChefs() {
  try {
    const chefs = await queryDocuments('users', [
      ['role', '==', 'homechef'],
      ['rating', '>=', 4.0]
    ]);

    console.log('Found chefs:', chefs);
    // Display chefs in UI
  } catch (error) {
    console.error('Failed to load chefs:', error.message);
  }
}
```

### Example: Upload Profile Picture

```javascript
import { uploadFile, updateUserProfile, getCurrentUser } from './firebaseServices.js';

async function uploadProfilePicture(file) {
  try {
    const user = await getCurrentUser();
    
    // Upload to Storage
    const photoURL = await uploadFile(
      `users/${user.uid}/profile-picture`,
      file
    );

    // Update user profile
    await updateUserProfile(user.uid, { photoURL });

    alert('Profile picture updated!');
  } catch (error) {
    alert('Upload failed: ' + error.message);
  }
}
```

## Backend Usage

### Using Firebase Service in Controllers

```javascript
// In your controller
const firebaseService = require('../services/firebaseService');

exports.createOrder = async (req, res) => {
  try {
    const { items, totalPrice, chefId } = req.body;
    const userId = req.user.uid; // From auth middleware

    const order = await firebaseService.createOrder({
      userId,
      chefId,
      items,
      totalPrice,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      data: order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
```

### Updating Auth Middleware for Firebase

```javascript
// In middleware/authMiddleware.js
const { auth } = require('../config/firebase');

async function verifyToken(req, res, next) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decodedToken = await auth.verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
}

module.exports = verifyToken;
```

## Firestore Database Structure

Recommended collection structure:

```
users/
  {uid}
    - uid: string
    - email: string
    - displayName: string
    - role: 'user' | 'homechef' | 'admin'
    - phoneNumber: string
    - profileImage: string (URL)
    - rating: number
    - createdAt: timestamp
    - updatedAt: timestamp

orders/
  {orderId}
    - userId: string (user UID)
    - chefId: string (chef UID)
    - items: array
    - totalPrice: number
    - status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled'
    - deliveryAddress: object
    - paymentStatus: 'pending' | 'completed' | 'failed'
    - createdAt: timestamp
    - updatedAt: timestamp

menus/
  {menuId}
    - chefId: string
    - itemName: string
    - description: string
    - price: number
    - image: string (URL)
    - category: string
    - available: boolean
    - createdAt: timestamp

subscriptions/
  {subscriptionId}
    - userId: string
    - chefId: string
    - meals: array (daily meals included)
    - price: number
    - startDate: date
    - endDate: date
    - status: 'active' | 'paused' | 'cancelled'
    - createdAt: timestamp

ratings/
  {ratingId}
    - userId: string
    - chefId: string
    - rating: number (1-5)
    - review: string
    - createdAt: timestamp
```

## Real-time Features

Use Realtime Database for live features:

```javascript
// Backend: Broadcast order status update
const firebaseService = require('../services/firebaseService');

await firebaseService.setRealtimeData(`orders/${orderId}/status`, 'preparing');
```

## Security Rules (Firebase Console)

Set these Firestore security rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own profile
    match /users/{uid} {
      allow read, write: if request.auth.uid == uid;
    }

    // Orders: users can read their own, admins can read all
    match /orders/{document=**} {
      allow read: if request.auth.uid == resource.data.userId || request.auth.token.role == 'admin';
      allow create: if request.auth != null;
      allow update: if request.auth.uid == resource.data.userId || request.auth.token.role == 'admin';
    }

    // Menus: anyone can read, only chefs can write their own
    match /menus/{document=**} {
      allow read: if true;
      allow create, update, delete: if request.auth.uid == resource.data.chefId;
    }

    // Subscriptions: users can read/write their own
    match /subscriptions/{document=**} {
      allow read, write: if request.auth.uid == resource.data.userId;
    }

    // Ratings: anyone can create, users can read/write their own
    match /ratings/{document=**} {
      allow create: if request.auth != null;
      allow read, write: if request.auth.uid == resource.data.userId;
    }

    // Default deny
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

## API Routes Migration

Update your routes to use Firebase:

```javascript
// Before: MongoDB
router.post('/users/:id', updateUser);

// After: Firebase
router.post('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;
    
    await firebaseService.updateUserProfile(id, data);
    
    res.json({ success: true, message: 'User updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});
```

## Troubleshooting

### "Firebase initialization error"
- ✅ Check if `firebase-service-account-key.json` exists in `backend/config/`
- ✅ Verify `FIREBASE_SERVICE_ACCOUNT_KEY_PATH` in `.env`
- ✅ Ensure service account has proper permissions

### "Authentication failed"
- ✅ Verify Firebase Config in `firebase.js` (apiKey, projectId, etc.)
- ✅ Check if user exists in Firebase Auth
- ✅ Check browser console for CORS errors

### "Firestore permission denied"
- ✅ Update security rules in Firebase Console
- ✅ Verify user is authenticated
- ✅ Check if user has correct role/UID

## Next Steps

1. ✅ Test authentication (register/login)
2. ✅ Create sample orders
3. ✅ Set up real-time notifications
4. ✅ Migrate remaining features from MongoDB
5. ✅ Update all routes to use Firebase
6. ✅ Deploy to Firebase Hosting or your server

---

For more information, visit: https://firebase.google.com/docs
