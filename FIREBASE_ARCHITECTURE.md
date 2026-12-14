# Firebase Integration - Architecture Overview

## System Architecture

### Frontend Architecture
```
┌─────────────────────────────────────────────────────────────┐
│                    Web Browser                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────────┐      ┌──────────────────────┐    │
│  │   HTML Pages         │      │   JavaScript         │    │
│  │  (Login.html,        │      │  (firebaseServices)  │    │
│  │   Register.html)     │      │                      │    │
│  └──────────────┬───────┘      └──────────┬───────────┘    │
│                 │                         │                 │
│                 └─────────────┬───────────┘                 │
│                               │                             │
│                     ┌─────────▼─────────┐                  │
│                     │  firebase.js      │                  │
│                     │  (Config & Init)  │                  │
│                     └─────────┬─────────┘                  │
│                               │                             │
│   ┌──────────────┬────────────┼────────────┬─────────────┐ │
│   │              │            │            │             │ │
│   ▼              ▼            ▼            ▼             ▼ │
│ Auth        Firestore      Storage      Analytics      DB   │
│                                                              │
└─────────────────────────────────────────────────────────────┘
        │              │              │            │
        │ HTTPS        │ HTTPS        │ HTTPS      │
        │              │              │            │
        ▼              ▼              ▼            ▼
    ┌─────────────────────────────────────────────────┐
    │         Firebase Services (Google Cloud)        │
    └─────────────────────────────────────────────────┘
```

### Backend Architecture
```
┌──────────────────────────────────────────────────────────┐
│                   Node.js Server                         │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  Express Routes                                         │
│  ├─ /auth/register                                      │
│  ├─ /auth/login                                         │
│  ├─ /orders                                             │
│  ├─ /users                                              │
│  └─ ...                                                 │
│         │                                               │
│         ▼                                               │
│  Controllers                                            │
│  ├─ authController                                      │
│  ├─ orderController                                     │
│  ├─ userController                                      │
│  └─ ...                                                 │
│         │                                               │
│         ▼                                               │
│  Services                                               │
│  ├─ firebaseService.js  ◄──── firebaseAuthMiddleware   │
│  ├─ socketService.js                                    │
│  └─ ...                                                 │
│         │                                               │
│         ▼                                               │
│  firebase.js (Admin SDK)                                │
│                                                          │
│  ┌────────────┬──────────────┬──────────────┐          │
│  │  Auth      │  Firestore   │  Storage     │          │
│  │            │  (Database)  │              │          │
│  └────────────┴──────────────┴──────────────┘          │
│                                                          │
└──────────────────────────────────────────────────────────┘
        │
        │ Admin SDK
        │
        ▼
    ┌─────────────────────────────────┐
    │  Firebase (Google Cloud)        │
    │  ├─ Authentication              │
    │  ├─ Firestore Database          │
    │  ├─ Realtime Database           │
    │  └─ Cloud Storage               │
    └─────────────────────────────────┘
```

### Complete System Flow
```
    User Action (Register)
            │
            ▼
    ┌───────────────────┐
    │ HTML Form         │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────────────┐
    │ firebaseServices.js        │
    │ registerUser()             │
    └─────────────┬─────────────┘
                  │
                  ▼
    ┌───────────────────────────────────┐
    │ firebase.js (SDK Initialized)     │
    └─────────────┬─────────────────────┘
                  │
          ┌───────┴────────┐
          │                │
          ▼                ▼
    Firebase Auth    Firestore
    (Create User)    (Create Profile)
          │                │
          └────────┬───────┘
                   │
                   ▼
            Return to Frontend
                   │
                   ▼
            Show Success Message
                   │
                   ▼
            Redirect to Dashboard
```

### Data Flow: Create Order
```
    User clicks "Place Order"
             │
             ▼
    ┌────────────────────────┐
    │ Frontend Page          │
    │ Validates Form         │
    └─────────┬──────────────┘
              │
              ▼
    ┌────────────────────────────────────┐
    │ firebaseServices.js                │
    │ createDocument('orders', data)     │
    └─────────┬────────────────────────┬─┘
              │                        │
              ▼                        │
    ┌──────────────────────┐         │
    │ firebase.js          │         │
    │ (Modular SDK)        │         │
    └─────────┬────────────┘         │
              │                      │
              ▼                      │
    ┌──────────────────────────────┐│
    │ Firestore SDK                ││
    │ (Upload to Cloud)            ││
    └─────────┬────────────────────┘│
              │                     │
              ▼                     │
    ┌──────────────────────┐       │
    │ Firestore Database   │       │
    │ /orders/{docId}      │       │
    │ (Data Stored)        │       │
    └──────────────────────┘       │
                                   │
    ┌──────────────────────────────┘
    │
    ▼
Backend (Optional - if using API)
    │
    ▼
firebaseService.createOrder()
    │
    ▼
Firestore (same document)
```

## Data Structure

### Collections in Firestore
```
firestore/
├── users/
│   ├── {uid}
│   │   ├── uid: string
│   │   ├── email: string
│   │   ├── displayName: string
│   │   ├── role: "user" | "homechef" | "admin"
│   │   ├── photoURL: string
│   │   └── createdAt: timestamp
│   │
│   └── {uid2}
│
├── orders/
│   ├── {orderId}
│   │   ├── userId: string (reference to users/{uid})
│   │   ├── chefId: string (reference to users/{uid})
│   │   ├── items: array
│   │   ├── totalPrice: number
│   │   ├── status: "pending" | "confirmed" | "delivered"
│   │   └── createdAt: timestamp
│   │
│   └── {orderId2}
│
├── menus/
│   ├── {menuId}
│   │   ├── chefId: string
│   │   ├── itemName: string
│   │   ├── price: number
│   │   ├── available: boolean
│   │   └── createdAt: timestamp
│   │
│   └── {menuId2}
│
├── subscriptions/
│   └── {subscriptionId}
│
└── ratings/
    └── {ratingId}
```

## Authentication Flow

### Registration
```
User enters email/password
        │
        ▼
Frontend validates
        │
        ▼
registerUser() in firebaseServices.js
        │
        ├─→ auth.createUserWithEmailAndPassword()
        │   ├─→ Firebase Auth (creates user)
        │   └─→ Returns { uid, email }
        │
        ├─→ db.collection('users').doc(uid).set()
        │   └─→ Firestore (saves profile)
        │
        ▼
Return user object
        │
        ▼
Frontend redirects to Login
```

### Login
```
User enters email/password
        │
        ▼
Frontend validates
        │
        ▼
loginUser() in firebaseServices.js
        │
        ▼
auth.signInWithEmailAndPassword()
        │
        ├─→ Firebase Auth (verifies)
        ├─→ Sets session token
        └─→ Enables auto-persistence
        │
        ▼
Return user object
        │
        ├─→ Frontend gets user profile
        └─→ Redirects based on role
```

### API Request Flow
```
Frontend makes API request
        │
        ├─→ Header: Authorization: Bearer {idToken}
        │
        ▼
Backend receives request
        │
        ▼
verifyFirebaseToken() middleware
        │
        ├─→ Extract token from header
        ├─→ auth.verifyIdToken(token)
        ├─→ Firebase Auth verifies
        └─→ Returns decodedToken
        │
        ▼
Token valid?
        │
    ┌───┴────┐
    │        │
   Yes      No
    │        │
    │        ▼
    │    Return 401 Unauthorized
    │
    ▼
Attach user to request (req.user)
    │
    ▼
Pass to route handler
    │
    ▼
Route uses firebaseService
    │
    ▼
Access Firestore via Admin SDK
    │
    ▼
Return response to client
```

## File Dependencies

```
Frontend:
  ├─ Login.html / Register.html / Welcome.html
  │  └─→ firebaseServices.js
  │      └─→ firebase.js
  │
  └─ Any custom HTML page
     └─→ firebaseServices.js
         └─→ firebase.js

Backend:
  ├─ server.js
  │  └─→ backend/config/firebase.js
  │      └─→ firebase-admin
  │
  ├─ routes/*.js
  │  ├─→ middleware/firebaseAuthMiddleware.js
  │  │   └─→ backend/config/firebase.js
  │  │
  │  └─→ controllers/*.js
  │      └─→ services/firebaseService.js
  │          └─→ backend/config/firebase.js
  │
  └─ services/firebaseService.js
     └─→ backend/config/firebase.js
```

## Deployment Architecture

```
┌────────────────────────────────────────────────────────┐
│                   Production                           │
├────────────────────────────────────────────────────────┤
│                                                        │
│  ┌──────────────────────────────────────────────┐    │
│  │ Frontend (Firebase Hosting or Custom Domain)│    │
│  │ ├─ HTML/CSS/JS files                        │    │
│  │ ├─ firebase.js                              │    │
│  │ └─ firebaseServices.js                      │    │
│  └───────────────────┬──────────────────────────┘    │
│                      │ HTTPS                         │
│  ┌──────────────────▼──────────────────┐            │
│  │ Firebase (Google Cloud)             │            │
│  │ ├─ Firebase Authentication          │            │
│  │ ├─ Firestore Database               │            │
│  │ ├─ Cloud Storage                    │            │
│  │ └─ Cloud Functions (optional)       │            │
│  └─────────────────────────────────────┘            │
│                      ▲                               │
│                      │ HTTPS                         │
│  ┌───────────────────┴──────────────────┐           │
│  │ Backend (Node.js on VPS/Heroku/etc)  │           │
│  │ ├─ Express Server                    │           │
│  │ ├─ Routes                            │           │
│  │ └─ Firebase Admin SDK                │           │
│  └────────────────────────────────────────┘           │
│                                                        │
└────────────────────────────────────────────────────────┘
```

## Performance Considerations

### Read Operations
```
Direct (Frontend to Firestore): ~100-200ms
├─ Network latency
├─ Authentication
└─ Query execution

API Request (Frontend → Backend → Firestore): ~200-400ms
├─ Network to backend
├─ Backend processing
├─ Backend to Firestore
└─ Return response
```

### Write Operations
```
Direct (Frontend to Firestore): ~150-300ms
├─ Validation
├─ Authentication
├─ Database write
└─ Confirmation

Batch Operations: Better performance
```

## Security Model

```
┌──────────────────────────────────┐
│ User Tier                        │
├──────────────────────────────────┤
│ Firebase Authentication          │
│ (Validates email & password)     │
└──────────────────────┬───────────┘
                       │
┌──────────────────────▼───────────┐
│ JWT Token Tier                   │
├──────────────────────────────────┤
│ ID Token issued by Firebase      │
│ (Passed with every API request)  │
└──────────────────────┬───────────┘
                       │
┌──────────────────────▼───────────┐
│ Firestore Rules Tier             │
├──────────────────────────────────┤
│ Rules check:                     │
│ ├─ User is authenticated         │
│ ├─ User has correct role         │
│ └─ User owns the data            │
└──────────────────────────────────┘
```

---

For more details, see:
- FIREBASE_INTEGRATION.md - Detailed implementation
- FIREBASE_QUICKSTART.md - Quick examples
- FIREBASE_MIGRATION_GUIDE.md - Migration strategy
