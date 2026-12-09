# 🥑 Diet Manager — Full-Stack MERN Application

A modern, high-performance **Diet & Nutrition Manager** built on the **MERN** stack (MongoDB, Express, React, Node.js) styled with an accessible, tactile **Claymorphism** design system and smooth **Motion** physics.

---

## 📋 Table of Contents

- [Prerequisites](#-prerequisites)
- [Project Architecture](#-project-architecture)
- [Quick Start (Local Development)](#-quick-start-local-development)
- [MongoDB & MongoDB Compass Setup](#-mongodb--mongodb-compass-setup)
- [Environment Configuration](#-environment-configuration)
- [Database Collections & Schemas](#-database-collections--schemas)
- [API Route Documentation](#-api-route-documentation)
- [Available Scripts](#-available-scripts)
- [Troubleshooting & Offline Fallback](#-troubleshooting--offline-fallback)

---

## 💻 Prerequisites

Ensure you have the following installed on your local development machine:

1. **Node.js**: Version **18.0.0 or higher** (v20+ recommended)
2. **npm**: Version **9.0.0 or higher**
3. **MongoDB Community Server**: Version **6.0+ or 7.0+**
4. **MongoDB Compass**: Official GUI client for MongoDB inspection
5. **VS Code**: Recommended editor (with ESLint and Tailwind CSS extensions)

---

## 🏗 Project Architecture

```text
diet-manager/
├── server.ts                   # Express server entry point & Vite dev middleware
├── server/
│   ├── config/
│   │   └── db.ts               # MongoDB connection lifecycle & Compass compatibility
│   ├── controllers/            # Protected business logic & user isolation
│   │   ├── authController.ts
│   │   ├── exerciseController.ts
│   │   ├── reportController.ts
│   │   ├── waterController.ts
│   │   └── weightController.ts
│   ├── middleware/
│   │   ├── auth.ts             # JWT authentication & req.user attachment
│   │   └── errorHandler.ts     # Centralized error handler (no stack leaks)
│   ├── models/                 # Mongoose schemas with compound indexes & offline stores
│   │   ├── ExerciseLog.ts
│   │   ├── Food.ts
│   │   ├── Meal.ts
│   │   ├── User.ts
│   │   ├── WaterLog.ts
│   │   └── WeightLog.ts
│   ├── routes/                 # RESTful API route definitions
│   │   ├── authRoutes.ts
│   │   ├── exerciseRoutes.ts
│   │   ├── foodRoutes.ts
│   │   ├── goalRoutes.ts
│   │   ├── mealRoutes.ts
│   │   ├── reportRoutes.ts
│   │   ├── waterRoutes.ts
│   │   └── weightRoutes.ts
│   ├── seed.ts                 # Explicit food catalog seed script
│   └── utils/                  # BMR, TDEE, validators, calculations
├── src/                        # React frontend (Vite + Tailwind + Motion)
│   ├── components/             # Claymorphism cards, modals, navigation portals
│   ├── services/
│   │   ├── apiClient.ts        # Centralized API client (derives base URL from env)
│   │   ├── authService.ts      # JWT session management
│   │   ├── apiMealService.ts
│   │   ├── apiWaterService.ts
│   │   ├── apiExerciseService.ts
│   │   ├── apiWeightService.ts
│   │   ├── apiReportService.ts
│   │   └── apiFoodService.ts
│   ├── types.ts                # TypeScript domain models & interfaces
│   └── App.tsx                 # Root application with Portal Card navigation
├── data/                       # Standalone offline JSON fallback storage (gitignored)
├── .env.example                # Canonical environment variable template
├── package.json
└── tsconfig.json
```

---

## 🚀 Quick Start (Local Development)

### 1. Extract or Clone the Project
Open the project directory in **VS Code**:
```bash
cd diet-manager
code .
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to create your local `.env`:
```bash
cp .env.example .env
```

Review your `.env` settings:
```env
MONGODB_URI=mongodb://127.0.0.1:27017/diet_manager
JWT_SECRET=diet_manager_clay_jwt_secret_key_2026_dev
PORT=3000
CLIENT_URL=http://localhost:3000
VITE_API_URL=/api
```

### 4. Start Local MongoDB
Make sure your local MongoDB service is running (see [MongoDB Setup](#-mongodb--mongodb-compass-setup) below).

### 5. (Optional) Run the Seed Script
To pre-populate the searchable generic food catalog (oats, chicken, eggs, rice, etc.):
```bash
npm run seed
```
*(Note: Real user accounts and personal logs are never overwritten.)*

### 6. Launch the Development Server
```bash
npm run dev
```
Open **http://localhost:3000** in your browser. The application will start immediately with full hot-reloading and direct API communication.

---

## 🍃 MongoDB & MongoDB Compass Setup

### Starting MongoDB Locally

- **macOS (Homebrew)**:
  ```bash
  brew services start mongodb-community
  ```
- **Linux (systemd)**:
  ```bash
  sudo systemctl start mongod
  sudo systemctl status mongod
  ```
- **Windows**:
  Open the **Services** application, locate **MongoDB Server**, and click **Start**, or run in an Administrator command prompt:
  ```cmd
  net start MongoDB
  ```

### Connecting with MongoDB Compass

1. Launch **MongoDB Compass**.
2. In the **New Connection** screen, paste:
   ```text
   mongodb://127.0.0.1:27017
   ```
3. Click **Connect**.
4. You will see the database named:
   ```text
   diet_manager
   ```
5. Inside `diet_manager`, the collections will appear as you use the application:
   - `users` — Registered user profiles, target weight, macro goals, and passwords (hashed with bcrypt).
   - `foods` — Searchable food & ingredient database with caloric & macro breakdown.
   - `meals` — Logged breakfast, lunch, snack, and dinner entries per user.
   - `waterlogs` — Daily hydration entries with timestamp and beverage type.
   - `exerciselogs` — Cardio, strength, and flexibility workout sessions with burned calories.
   - `weightlogs` — Weigh-in history records with delta calculations.

---

## ⚙️ Environment Configuration

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/diet_manager` | Local or remote MongoDB connection string |
| `JWT_SECRET` | `diet_manager_clay_jwt_secret_key_2026_dev` | Secret used to sign/verify JWT session tokens |
| `PORT` | `3000` | Local port bound by Express |
| `CLIENT_URL` | `http://localhost:3000` | Allowed origin for backend CORS headers |
| `VITE_API_URL` | `/api` | Base URL used by the frontend API client |
| `GEMINI_API_KEY` | *(optional)* | Google GenAI API key for optional smart nutrition assistance |

---

## 🔒 Security & User Isolation

- **Authentication**: Stateless JSON Web Tokens (JWT) signed using `JWT_SECRET` with 7-day expiration.
- **Strict User Ownership**: All protected endpoints derive identity exclusively from `req.user.id` (`req.user._id`) extracted by the `protect` middleware. The backend **never** accepts `userId` from request bodies, query strings, or client state.
- **Password Safety**: Passwords are securely hashed using `bcrypt` (10 rounds of salt) and automatically excluded from database query projections (`select: false`).
- **Sanitized Errors**: The centralized `errorHandler` middleware catches Mongoose validation errors, duplicate keys, and invalid tokens, returning friendly JSON responses without exposing stack traces or internals.

---

## 📡 API Route Documentation

### Health Check
- `GET /api/health` — Verifies server health and reports MongoDB connection state (`connected` / `offline_fallback`).

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Create account with initial profile & dietary preferences.
- `POST /api/auth/login` — Authenticate user and receive JWT token.
- `GET /api/auth/me` *(Protected)* — Retrieve currently logged-in user profile.
- `PUT /api/auth/profile` *(Protected)* — Update user profile, targets, and preferences.
- `POST /api/auth/logout` *(Protected)* — Invalidate client session.

### Meals (`/api/meals`)
- `GET /api/meals` *(Protected)* — List logged meals (supports optional `?date=YYYY-MM-DD`).
- `GET /api/meals/today` *(Protected)* — Retrieve today's meals and nutrition totals.
- `GET /api/meals/history` *(Protected)* — Retrieve complete meal history.
- `GET /api/meals/daily-summary` *(Protected)* — Get calorie budget & macro breakdown for a date.
- `POST /api/meals` *(Protected)* — Log a new meal item.
- `PUT /api/meals/:id` *(Protected)* — Update an existing meal log.
- `DELETE /api/meals/:id` *(Protected)* — Remove a meal log.

### Water (`/api/water`)
- `GET /api/water/today` *(Protected)* — Today's total hydration, goal percentage, and entries.
- `GET /api/water/history` *(Protected)* — Hydration history grouped by day.
- `POST /api/water` *(Protected)* — Log water intake in milliliters (with rapid click debounce).
- `DELETE /api/water/:id` *(Protected)* — Remove a water intake log.

### Exercise (`/api/exercises`)
- `GET /api/exercises/today` *(Protected)* — Today's workouts, duration, and burned calories.
- `GET /api/exercises/history` *(Protected)* — Recent workout history.
- `POST /api/exercises` *(Protected)* — Log a workout session (Walking, Running, Cycling, Gym, Yoga).
- `PUT /api/exercises/:id` *(Protected)* — Edit workout duration or activity.
- `DELETE /api/exercises/:id` *(Protected)* — Delete a workout record.

### Weight & Goals (`/api/weights`, `/api/goals`)
- `GET /api/weights` *(Protected)* — Retrieve weight history with progress deltas.
- `POST /api/weights` *(Protected)* — Record a new weigh-in.
- `PUT /api/weights/:id` *(Protected)* — Edit a weight record.
- `DELETE /api/weights/:id` *(Protected)* — Delete a weight record.
- `GET /api/goals` *(Protected)* — Get target weight, start weight, and goal completion status.
- `PUT /api/goals` *(Protected)* — Update target weight and primary objective.

### Reports & Analytics (`/api/reports`)
- `GET /api/reports/weekly` *(Protected)* — Aggregate 7-day analytics across meals, water, workouts, weight deltas, and macro compliance.

### Food Catalog (`/api/foods`)
- `GET /api/foods` — Search foods by keyword (`?q=...`) or category (`?category=...`).
- `GET /api/foods/:id` — Get detailed food item nutrition.

---

## 🛠 Available Scripts

In the project root, you can run:

- `npm run dev` — Starts the Express server with embedded Vite middleware on port 3000.
- `npm run seed` — Populates MongoDB with the standard generic food dataset.
- `npm run build` — Compiles the React client with Vite and bundles `server.ts` into `dist/server.cjs` via esbuild.
- `npm start` — Runs the compiled standalone production server (`dist/server.cjs`).
- `npm run lint` — Runs TypeScript compiler checks (`tsc --noEmit`) to verify type safety.
- `npm run clean` — Removes build artifacts.

---

## 🛡 Troubleshooting & Offline Fallback

- **"MongoDB connection attempt failed"**:
  If MongoDB is not installed or running, the application **automatically falls back to an embedded JSON store** located in the `data/` directory. All features (meals, profile, water, exercise, reports) remain fully functional in offline mode.
- **Port Conflict**:
  If port 3000 is already in use by another local process, you can change the port in `.env` (`PORT=5000`) and set `VITE_API_URL=http://localhost:5000/api`.
- **Compass cannot find `diet_manager`**:
  MongoDB only displays a database in Compass once at least one document is written. Run `npm run seed` or register a new user in the application, and click **Refresh** in Compass.
