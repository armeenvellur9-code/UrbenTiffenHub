# Urban Tiffin Hub

Urban Tiffin Hub is a full-stack food ordering platform that connects customers with local home chefs. It supports customer, home-chef, and administrator workflows for discovering meals, managing menus and orders, creating subscriptions, processing payments, and tracking platform activity.

## Features

- Customer registration and login
- Home-chef registration and profile management
- Customer, chef, and administrator dashboards
- Menu browsing and tiffin service discovery
- Order placement and order-status management
- Subscription management
- Ratings and reviews
- Razorpay payment integration
- Firebase Authentication, Firestore, Realtime Database, and Storage
- MongoDB-backed Express API
- Real-time updates with Socket.IO
- Docker-based local backend setup

## Tech Stack

### Frontend

- HTML5
- CSS3
- Vanilla JavaScript
- Firebase Web SDK

### Backend

- Node.js
- Express.js
- MongoDB and Mongoose
- Firebase Admin SDK
- Socket.IO
- Razorpay
- JWT authentication

### Deployment

- Firebase Hosting
- Docker and Docker Compose

## Project Structure

```text
Urban Tiffen Hub/
├── *.html                 # Frontend pages
├── *.css                  # Page and shared styles
├── *.js                   # Frontend application logic
├── images/                # Images and static assets
├── backend/
│   ├── config/            # Database and Firebase configuration
│   ├── controllers/       # Request handlers
│   ├── middleware/        # Authentication, validation, and security
│   ├── models/            # MongoDB models
│   ├── routes/            # Express API routes
│   ├── services/          # Firebase, database, and socket services
│   ├── tests/             # Jest tests
│   ├── server.js          # Backend entry point
│   ├── package.json       # Backend dependencies and scripts
│   └── .env.example       # Backend environment template
├── firebase.json          # Firebase Hosting configuration
└── .firebaserc            # Firebase project mapping
```

## Getting Started

### Prerequisites

- Node.js 18 or later
- npm
- MongoDB, or Docker with Docker Compose
- A Firebase project
- A Razorpay account for payment testing, if payment features are required

### 1. Clone the Repository

```bash
git clone https://github.com/armeenvellur9-code/UrbenTiffenHub.git
cd UrbenTiffenHub
```

### 2. Configure the Backend

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your MongoDB, JWT, Firebase, and Razorpay values.

Place the Firebase service account key in:

```text
backend/config/firebase-service-account-key.json
```

Set `FIREBASE_SERVICE_ACCOUNT_KEY_PATH` to the key's path in `backend/.env`.

> Never commit `.env` files or Firebase service account keys to source control.

### 3. Start the Backend

```bash
npm start
```

For automatic restarts during development:

```bash
npm run dev
```

The API runs at `http://localhost:5000` by default.

Useful endpoints:

- Health check: `http://localhost:5000/api/health`
- API base: `http://localhost:5000/api`

### 4. Run the Frontend

Open `welcome.html` directly or serve the project with a local static server.

Using VS Code Live Server:

1. Open `welcome.html`.
2. Start Live Server.
3. Open the provided local URL.

Firebase Hosting also redirects `/` to `welcome.html`.

## Run with Docker

From the `backend` directory:

```bash
cd backend
docker compose up --build
```

This starts the API on port `5000` and MongoDB on port `27017`.

Optional MongoDB Express UI:

```bash
docker compose --profile dev up
```

MongoDB Express will be available at `http://localhost:8081`.

## API Overview

The backend exposes routes for:

- Authentication
- Users
- Home chefs
- Orders
- Subscriptions
- Ratings
- Payments
- Analytics
- Search
- Administration
- Storage
- Firebase operation debugging

## Testing

Run backend tests from the backend directory:

```bash
cd backend
npm test
```

## Firebase Deployment

Install the Firebase CLI and authenticate:

```bash
npm install -g firebase-tools
firebase login
firebase use urben-tiffen-hub
firebase deploy --only hosting
```

## Configuration Notes

- Frontend Firebase configuration is in `firebase.js`.
- Backend Firebase setup is in `backend/config/firebase.js`.
- Environment variables are documented in `backend/.env.example`.
- Firebase Hosting configuration is in `firebase.json`.
- The frontend's database and authentication modules also include browser-storage fallbacks for local development.

## Security

- Use strong, unique JWT and session secrets.
- Keep Firebase private keys outside the repository.
- Restrict Firebase and database security rules before production deployment.
- Replace development MongoDB credentials before exposing Docker services.
- Use environment variables for all API keys and secrets.
- Enable HTTPS and appropriate CORS origins in production.

## Documentation

Additional setup and Firebase guides are included in the repository:

- `FIREBASE_QUICKSTART.md`
- `FIREBASE_INTEGRATION.md`
- `FIREBASE_ARCHITECTURE.md`
- `FIREBASE_MIGRATION_GUIDE.md`
- `FIREBASE_SETUP_CHECKLIST.md`
- `START_HERE.txt`

## License

This project is currently marked with the ISC license in `backend/package.json`. Add a separate license file if the project is intended for public distribution.
