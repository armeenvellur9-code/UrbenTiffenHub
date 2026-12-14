# Firebase Integration Setup Checklist

Complete these steps to fully integrate Firebase into Urban Tiffin Hub.

## ✅ Phase 1: Backend Setup (15 mins)

- [ ] **1.1** Install Firebase Admin SDK
  ```bash
  cd backend
  npm install firebase-admin
  npm install
  ```

- [ ] **1.2** Download Service Account Key
  - Go to [Firebase Console](https://console.firebase.google.com)
  - Select "urben-tiffen-hub" project
  - Click ⚙️ Project Settings → Service Accounts
  - Click "Generate New Private Key"
  - Save as `backend/config/firebase-service-account-key.json`

- [ ] **1.3** Create `.env` file in `backend/`
  ```bash
  cp backend/.env.example backend/.env
  ```
  Edit and add:
  ```env
  FIREBASE_SERVICE_ACCOUNT_KEY_PATH=./config/firebase-service-account-key.json
  PORT=5000
  NODE_ENV=development
  ```

- [ ] **1.4** Add to `.gitignore` (if using git)
  ```
  backend/config/firebase-service-account-key.json
  backend/.env
  ```

- [ ] **1.5** Update `backend/server.js` to initialize Firebase
  ```javascript
  require('dotenv').config();
  const { admin, db, auth } = require('./config/firebase');
  ```

## ✅ Phase 2: Frontend Setup (10 mins)

- [ ] **2.1** Copy Firebase files to project root
  - ✅ Already created: `firebase.js`
  - ✅ Already created: `firebaseServices.js`

- [ ] **2.2** Test Firebase in browser
  - Open browser console
  - Check for "✅ Firebase initialized successfully" message
  - Should see no errors

- [ ] **2.3** Set up example pages (optional)
  - ✅ Available: `Login-FIREBASE.html`
  - ✅ Available: `Register-FIREBASE.html`
  - ✅ Available: `Welcome-FIREBASE.html`

## ✅ Phase 3: Firestore Setup (5 mins)

- [ ] **3.1** Create Collections in Firebase Console
  - Go to Firebase Console → Firestore Database
  - Create these collections:
    - [ ] `users` (for user profiles)
    - [ ] `orders` (for orders)
    - [ ] `menus` (for menu items)
    - [ ] `subscriptions` (for subscriptions)
    - [ ] `ratings` (for reviews)

- [ ] **3.2** Set Security Rules
  - Go to Firestore → Rules
  - Replace with rules from FIREBASE_INTEGRATION.md
  - Click Publish

## ✅ Phase 4: Authentication Setup (10 mins)

- [ ] **4.1** Enable Authentication Methods
  - Go to Firebase Console → Authentication
  - Click "Get Started"
  - Enable "Email/Password"

- [ ] **4.2** Create a test user
  - Go to Firebase Console → Authentication → Users
  - Click "Add user"
  - Test email: `test@example.com`
  - Test password: `Test@123`

## ✅ Phase 5: Middleware Updates (15 mins)

- [ ] **5.1** Create Firebase auth middleware
  - ✅ Created: `backend/middleware/firebaseAuthMiddleware.js`

- [ ] **5.2** Update your existing auth routes
  - See example: `backend/routes/exampleOrderRoutes.js`
  - Replace old MongoDB auth with Firebase

- [ ] **5.3** Update all API routes to:
  - Import firebaseService
  - Use @verifyFirebaseToken middleware
  - Replace MongoDB queries with Firebase queries

## ✅ Phase 6: Migration (30 mins per feature)

For each feature (auth, orders, users, etc.):

1. **Update Controller**
   ```javascript
   const firebaseService = require('../services/firebaseService');
   ```

2. **Update Routes**
   - Add `verifyFirebaseToken` middleware
   - Replace MongoDB operations with Firebase operations

3. **Update Frontend**
   - Import from `firebaseServices.js`
   - Update API calls to use Firebase
   - Or keep API endpoints but ensure they use Firebase on backend

4. **Test**
   - Test each endpoint
   - Check Firebase Console for new data

## ✅ Phase 7: Testing

- [ ] **7.1** Test User Registration
  - [ ] Form validation works
  - [ ] User created in Firebase Auth
  - [ ] User profile created in Firestore
  - [ ] Redirect works correctly

- [ ] **7.2** Test User Login
  - [ ] Login with correct credentials works
  - [ ] Login with wrong credentials fails
  - [ ] Redirect based on role works
  - [ ] Session persists on page refresh

- [ ] **7.3** Test Orders
  - [ ] User can create order
  - [ ] Order appears in Firestore
  - [ ] User can view their orders
  - [ ] Order status updates work

- [ ] **7.4** Test Chefs
  - [ ] Chef profile shows correctly
  - [ ] Chef menu items load
  - [ ] Chef can update menu

- [ ] **7.5** Test Subscriptions
  - [ ] User can create subscription
  - [ ] Subscription shows in Firestore
  - [ ] Can update/cancel subscription

## ✅ Phase 8: Deployment

- [ ] **8.1** Remove test data from Firebase

- [ ] **8.2** Review Security Rules
  - [ ] Rules match your requirements
  - [ ] No overly permissive rules
  - [ ] Test rules with Simulator

- [ ] **8.3** Set up Firebase Hosting (optional)
  - ```bash
    npm install -g firebase-tools
    firebase login
    firebase init hosting
    firebase deploy
    ```

- [ ] **8.4** Set up Environment Variables
  - Add Firebase credentials to production
  - Update `.env` for deployment

- [ ] **8.5** Enable Backups
  - Go to Firestore → Backups
  - Set up automated daily backups

## ✅ Phase 9: Monitoring

- [ ] **9.1** Set up Firestore Monitoring
  - Go to Firebase Console → Firestore → Monitoring
  - Set up alerts for:
    - [ ] High read/write count
    - [ ] Storage limits

- [ ] **9.2** Enable Google Analytics
  - Already configured in `firebase.js`
  - Check Analytics Dashboard

- [ ] **9.3** Monitor Firebase Usage
  - Check Firebase Console → Usage and Billing
  - Understand pricing model
  - Set spending limits if needed

## 📋 Feature Migration Checklist

### Authentication ✅
- [ ] RegisterUser works with Firebase
- [ ] LoginUser works with Firebase
- [ ] LogoutUser works with Firebase
- [ ] Session persists correctly
- [ ] Password reset works
- [ ] Email verification (optional)

### Users ✅
- [ ] Get user profile
- [ ] Update user profile
- [ ] Delete user account
- [ ] User roles work (user, chef, admin)
- [ ] User photo upload

### Orders ✅
- [ ] Create order
- [ ] Get orders
- [ ] Update order status
- [ ] Cancel order
- [ ] Real-time order updates

### Menus ✅
- [ ] Chef creates menu items
- [ ] Users view menus
- [ ] Update menu item
- [ ] Delete menu item
- [ ] Menu item photos

### Subscriptions ✅
- [ ] Create subscription
- [ ] Get subscriptions
- [ ] Update subscription
- [ ] Cancel subscription
- [ ] Subscription pricing

### Ratings ✅
- [ ] Create rating
- [ ] Get ratings
- [ ] Calculate average rating
- [ ] Display ratings

### Payments ✅
- [ ] Process payment with Razorpay
- [ ] Record payment in Firestore
- [ ] Handle payment callbacks
- [ ] Refunds

### Notifications ✅
- [ ] Email notifications
- [ ] In-app notifications
- [ ] Order status notifications
- [ ] Promotional notifications

## 🔗 Useful Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Best Practices](https://firebase.google.com/docs/firestore/best-practices)
- [Firebase Security Rules](https://firebase.google.com/docs/firestore/security)
- [Firebase Pricing](https://firebase.google.com/pricing)

## 🆘 Troubleshooting

### Firebase not initializing
- ✅ Check service account key file exists
- ✅ Check FIREBASE_SERVICE_ACCOUNT_KEY_PATH is correct
- ✅ Check .env file is in backend folder

### "Permission denied" errors
- ✅ Check Firestore security rules
- ✅ Check user is authenticated
- ✅ Check user has correct role

### Collections not appearing
- ✅ Collections are created when first document is added
- ✅ Or create manually in Firebase Console
- ✅ Check rules aren't blocking reads

### Real-time updates not working
- ✅ Check watchCollection/watchDocument are called
- ✅ Check Firestore rules allow reads
- ✅ Check browser console for errors

---

**Next Step:** Start with Phase 1 - Backend Setup, then Phase 2 - Frontend Setup.

For detailed information, see `FIREBASE_INTEGRATION.md` and `FIREBASE_QUICKSTART.md`
