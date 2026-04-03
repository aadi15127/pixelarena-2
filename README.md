# ◈ PixelArena — Image Competition Platform

A real-time event-based competition platform where teams submit screenshots and accuracy is automatically calculated by comparing with a "golden image" using `pixelmatch`.

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + Vite |
| Backend | Node.js + Express |
| Database | MongoDB (Mongoose) |
| Real-time | Socket.io |
| Queue | Bull + Redis |
| Image Processing | pixelmatch + canvas |
| Auth | JWT (admin only) |
| File Upload | Multer |

---

## 📁 Project Structure

```
project/
├── backend/
│   ├── config/
│   │   ├── db.js           # MongoDB connection
│   │   └── redis.js        # Redis client config
│   ├── controllers/
│   │   ├── teamController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── auth.js         # JWT middleware
│   │   └── upload.js       # Multer config
│   ├── models/
│   │   ├── Team.js
│   │   └── GoldenImage.js
│   ├── routes/
│   │   ├── teamRoutes.js
│   │   └── adminRoutes.js
│   ├── socket/
│   │   └── index.js        # Socket.io setup
│   ├── workers/
│   │   └── imageQueue.js   # Bull queue + pixelmatch worker
│   ├── public/uploads/     # Uploaded images (auto-created)
│   ├── .env.example
│   ├── Dockerfile
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── components/
│   │   │   └── Nav.jsx
│   │   ├── pages/
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── UploadPage.jsx
│   │   │   ├── LeaderboardPage.jsx
│   │   │   ├── AdminLoginPage.jsx
│   │   │   └── AdminDashboard.jsx
│   │   ├── utils/
│   │   │   ├── api.js      # Axios instance
│   │   │   └── socket.js   # Socket.io client singleton
│   │   ├── index.css
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vite.config.js
└── docker-compose.yml
```

---

## ⚙️ Local Setup (Without Docker)

### Prerequisites
- Node.js 18+
- MongoDB running locally
- Redis running locally

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your values
npm install
npm run dev
```

The `canvas` package requires system libraries. On Ubuntu/Debian:
```bash
sudo apt-get install libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
```
On macOS: `brew install pkg-config cairo pango libpng jpeg giflib librsvg`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

### 3. Access

| URL | Description |
|-----|-------------|
| http://localhost:5173 | Frontend |
| http://localhost:5000 | Backend API |
| http://localhost:5173/leaderboard | Leaderboard |
| http://localhost:5173/admin | Admin dashboard |

---

## 🐳 Docker Setup (Recommended)

```bash
# Copy and configure env
cp backend/.env.example backend/.env

# Build and start all services
docker-compose up --build

# Access at:
# Frontend: http://localhost:5173
# API:      http://localhost:5000
```

---

## 🔑 Environment Variables (`backend/.env`)

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/pixelmatch_competition
JWT_SECRET=change_this_to_a_secure_random_string
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
CLIENT_URL=http://localhost:5173
```

---

## 📡 API Reference

### Team Endpoints (Public)

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/teams/register` | Register a new team |
| POST | `/api/teams/upload/:teamId` | Upload screenshot |
| GET | `/api/teams/leaderboard` | Get sorted leaderboard |

**Register body:**
```json
{ "name": "Team Rocket", "members": ["Ash", "Misty"] }
```

**Upload:** `multipart/form-data` with field `image`

### Admin Endpoints (JWT Required)

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/admin/login` | Get JWT token |
| GET | `/api/admin/teams` | List all teams |
| POST | `/api/admin/golden` | Upload golden image + trigger scoring |
| DELETE | `/api/admin/team/:id` | Delete a team |
| PUT | `/api/admin/team/:id/disqualify` | Toggle DQ status |
| POST | `/api/admin/recalculate` | Re-score all teams |

---

## ⚡ How It Works

### Accuracy Calculation Flow

1. Admin uploads the **golden image** via `/api/admin/golden`
2. Backend saves it and finds all teams with uploaded images
3. For each team, a **Bull job** is enqueued in Redis
4. Worker processes up to **5 jobs concurrently**:
   - Loads both images using `canvas`
   - Resizes team image to match golden dimensions
   - Runs `pixelmatch` pixel-by-pixel comparison
   - Calculates: `accuracy = ((totalPixels - mismatchedPixels) / totalPixels) * 100`
   - Saves result to MongoDB
5. Worker emits **`team-update`** event via Socket.io
6. Frontend receives update and **live-updates** the leaderboard

### Real-Time Updates

- Socket.io connection established on leaderboard page load
- `team-update` events received and merged into leaderboard state
- Teams automatically re-sorted by accuracy descending

---

## 🎯 Competition Flow

1. **Teams register** at `/register` → get unique Team ID stored in localStorage
2. **Teams upload** their screenshot at `/upload`
3. **Admin logs in** at `/admin/login`
4. **Admin uploads golden image** → all comparisons queued automatically
5. **Leaderboard updates live** as each comparison completes
6. Admin can **DQ or delete** teams from the dashboard

---

## 🔒 Security Notes

- Admin credentials stored in `.env` — never commit to git
- All admin routes protected by JWT middleware
- Disqualified teams cannot upload new images
- File type validation (PNG/JPG only) and size limit (5MB)
- Input validation on all endpoints
