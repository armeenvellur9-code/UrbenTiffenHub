# Firebase Integration - Quick Start Guide

## Step-by-Step Setup

### Step 1: Backend Setup

1. **Install Firebase Admin SDK**
   ```bash
   cd backend
   npm install firebase-admin
   ```

2. **Download Service Account Key**
   - Go to Firebase Console → Project Settings → Service Accounts
   - Click "Generate New Private Key"
   - Save as `backend/config/firebase-service-account-key.json`

3. **Create .env file in backend/**
   ```env
   FIREBASE_SERVICE_ACCOUNT_KEY_PATH=./config/firebase-service-account-key.json
   PORT=5000
   NODE_ENV=development
   ```

4. **Initialize Firebase in server.js**
   ```javascript
   require('dotenv').config();
   const { admin, db, auth } = require('./config/firebase');
   
   // Rest of your code...
   ```

### Step 2: Frontend Setup

1. **Firebase is already configured!**
   - `firebase.js` - Contains all Firebase initialization
   - `firebaseServices.js` - Contains all utility functions

2. **Use in your HTML files**
   ```html
   <script type="module">
     import { loginUser, registerUser } from './firebaseServices.js';
     
     // Your code here
   </script>
   ```

## Quick Reference

### Authentication

```javascript
// Register
import { registerUser } from './firebaseServices.js';
await registerUser(email, password, { displayName, role: 'user' });

// Login
import { loginUser } from './firebaseServices.js';
await loginUser(email, password);

// Logout
import { logoutUser } from './firebaseServices.js';
await logoutUser();

// Get current user
import { getCurrentUser } from './firebaseServices.js';
const user = await getCurrentUser();

// Watch auth state
import { watchAuthState } from './firebaseServices.js';
watchAuthState((user) => {
  if (user) console.log('Logged in:', user.email);
  else console.log('Logged out');
});
```

### Firestore (Cloud Database)

```javascript
import { 
  createDocument, 
  getDocument, 
  getAllDocuments, 
  queryDocuments,
  updateDocument,
  deleteDocument,
  watchDocument
} from './firebaseServices.js';

// Create
const docId = await createDocument('orders', {
  userId: user.uid,
  items: [...],
  total: 500
});

// Read
const order = await getDocument('orders', docId);

// Query
const myOrders = await queryDocuments('orders', [
  ['userId', '==', user.uid]
]);

// Update
await updateDocument('orders', docId, { status: 'completed' });

// Delete
await deleteDocument('orders', docId);

// Watch for changes
watchDocument('orders', docId, (updatedOrder) => {
  console.log('Order updated:', updatedOrder);
});
```

### Storage (File Upload)

```javascript
import { uploadFile, getFileURL, deleteFile } from './firebaseServices.js';

// Upload
const imageURL = await uploadFile('images/menu-item.jpg', file);

// Get URL
const url = await getFileURL('images/menu-item.jpg');

// Delete
await deleteFile('images/menu-item.jpg');
```

## Example: Complete Registration Flow

```html
<form id="registerForm">
  <input type="email" id="email" placeholder="Email" required>
  <input type="password" id="password" placeholder="Password" required>
  <input type="text" id="name" placeholder="Full Name" required>
  <select id="role">
    <option value="user">Regular User</option>
    <option value="homechef">Home Chef</option>
  </select>
  <button type="submit">Register</button>
</form>

<script type="module">
  import { registerUser } from './firebaseServices.js';

  document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const displayName = document.getElementById('name').value;
    const role = document.getElementById('role').value;

    try {
      const user = await registerUser(email, password, {
        displayName,
        role
      });

      alert('Registration successful!');
      window.location.href = 'Login.html';
    } catch (error) {
      alert('Error: ' + error.message);
    }
  });
</script>
```

## Example: Complete Login Flow

```html
<form id="loginForm">
  <input type="email" id="email" placeholder="Email" required>
  <input type="password" id="password" placeholder="Password" required>
  <button type="submit">Login</button>
</form>

<script type="module">
  import { loginUser, getCurrentUser, watchAuthState } from './firebaseServices.js';

  // Show login form only if not logged in
  watchAuthState((user) => {
    if (user) {
      // User is logged in
      console.log('Logged in as:', user.email);
      window.location.href = 'welcome.html';
    }
  });

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
      await loginUser(email, password);
      // Firebase auth will handle redirect
    } catch (error) {
      alert('Login failed: ' + error.message);
    }
  });
</script>
```

## Collections to Create

In Firebase Console, create these collections:

1. **users** - User profiles
2. **orders** - Customer orders
3. **menus** - Menu items from chefs
4. **subscriptions** - Subscription plans
5. **ratings** - Reviews/ratings
6. **notifications** - Push notifications

## Testing Firebase Connection

Create a test file `test-firebase.html`:

```html
<!DOCTYPE html>
<html>
<head>
  <title>Firebase Test</title>
</head>
<body>
  <h1>Firebase Test</h1>
  <p id="status">Testing...</p>

  <script type="module">
    import { getCurrentUser, createDocument, getDocument } from './firebaseServices.js';

    async function test() {
      try {
        // Test current user
        const user = await getCurrentUser();
        document.getElementById('status').innerHTML = `
          <p>✅ Firebase loaded</p>
          <p>Current user: ${user ? user.email : 'Not logged in'}</p>
        `;

        // Test Firestore
        const testId = await createDocument('test', { message: 'Hello Firebase!' });
        const testDoc = await getDocument('test', testId);
        document.getElementById('status').innerHTML += `
          <p>✅ Firestore works</p>
          <p>Test doc: ${JSON.stringify(testDoc)}</p>
        `;
      } catch (error) {
        document.getElementById('status').innerHTML = `❌ Error: ${error.message}`;
      }
    }

    test();
  </script>
</body>
</html>
```

## Need Help?

- 📚 Full Documentation: See `FIREBASE_INTEGRATION.md`
- 🔧 Backend Examples: Check `backend/services/firebaseService.js`
- 📱 Frontend Examples: Check `firebaseServices.js`
- 🔐 Security Rules: Update in Firebase Console → Firestore → Rules
