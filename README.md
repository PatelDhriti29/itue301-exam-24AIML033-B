# SwiftParcel Courier Booking & Tracking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Set A)  
**Student Roll No:** 24AIML033 | **Batch:** B  
**Repository:** `itue301-exam-24AIML033-B`

SwiftParcel is a full-stack MERN (MongoDB, Express.js, React + Vite, Node.js) web application for booking regional courier parcels, tracking deliveries with live status badges, managing dispatch hubs with in-memory caching, and processing asynchronous booking notifications via Node.js `EventEmitter`.

---

## Project Structure

```text
itue301-exam-24AIML033-B/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── seed.js
│   ├── config/
│   │   ├── cache.js
│   │   └── db.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   └── routes/
│       ├── authRoutes.js
│       ├── hubRoutes.js
│       └── parcelRoutes.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── api/
        │   └── client.js
        ├── context/
        │   └── AuthContext.jsx
        ├── components/
        │   ├── NavBar.jsx
        │   ├── ParcelCard.jsx
        │   └── ProtectedRoute.jsx
        └── pages/
            ├── AgentPanel.jsx
            ├── BookParcelPage.jsx
            ├── LoginPage.jsx
            └── MyParcelsPage.jsx
```

---

## Prerequisites & MongoDB Setup

1. **Node.js** (v18+ recommended) and **npm**
2. **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a **MongoDB Atlas** cluster URI.

### Environment Variables

Never commit `.env` files. Copy the example files and fill in your values:

**Backend (`backend/.env`):**
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=your_strong_random_jwt_secret
```

**Frontend (`frontend/.env`):**
```env
VITE_API_URL=http://localhost:5000
```

### Seed the Database

Seed 4 regional hubs (3 operational + 1 non-operational) plus sample customer and delivery agent accounts:

```bash
cd backend
npm install
npm run seed
```

Sample seeded accounts (for testing/viva):
- **Customer:** `dhriti@swiftparcel.in` / `Pass@123` (`role: "customer"`)
- **Delivery Agent:** `agent@swiftparcel.in` / `Pass@123` (`role: "agent"`)

---

## Running the Application

Backend and frontend run independently in separate terminals:

### 1. Run Backend
```bash
cd backend
npm install
npm start
# or: node server.js
```
The Express API starts on `http://localhost:5000`.

### 2. Run Frontend
```bash
cd frontend
npm install
npm run dev
```
The Vite React app starts on `http://localhost:5173`.

---

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a customer (bcrypt hash, role forced to `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password with bcrypt, issue JWT (`{ id, role }`, 1h expiry) |
| `GET` | `/api/v1/hubs` | Public | List all hubs (cached 60s in `node-cache`, returns `X-Cache: HIT/MISS`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle `isOperational` and invalidate hubs cache |
| `POST` | `/api/v1/parcels` | Customer | Validate & book parcel, compute charge server-side, emit `parcel-booked` |
| `GET` | `/api/v1/parcels/my` | Customer | List logged-in customer's parcels sorted newest first (`populate('originHubId', 'name city')`) |
| `GET` | `/api/v1/parcels` | Agent | List all parcels for delivery dispatch |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner only | Cancel parcel if owned by user (`403` otherwise) and status is `booked` |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance status strictly in sequence (`booked -> in-transit -> out-for-delivery -> delivered`) |

### Parcel Charge Rule
$$\text{charge} = \text{round}\big((50 + 20 \times \text{weightKg}) \times (\text{serviceType} === \text{express} ? 1.5 : 1)\big)$$

---

## Richardson Maturity Model Level

This API reaches **Level 2** of the Richardson Maturity Model: it models domain resources under distinct URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/:id/cancel`), uses appropriate HTTP methods (`GET`, `POST`, `PATCH`), and returns semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses do not embed HATEOAS hypermedia navigation links.

---

## Frontend Lazy-Loading Bundle Comparison (Task 2)

Measured using `npm run build` (`vite build`) before and after converting `AgentPanel` to `React.lazy()` + `<Suspense>`:

| Build Version | Main JS Bundle (`dist/assets/index-*.js`) | Lazy `AgentPanel` Chunk | Notes |
| --- | --- | --- | --- |
| **Before lazy loading** (eager import) | `181.87 kB` (gzip: `58.61 kB`) | None (bundled in main) | 40 modules transformed |
| **After lazy loading** (`React.lazy` + `Suspense`) | `179.69 kB` (gzip: `58.48 kB`) | `3.61 kB` (gzip: `1.37 kB`) | 41 modules transformed; `AgentPanel` downloads only when `/agent` is opened |

---

## Cache Timing Evidence (`GET /api/v1/hubs` — Task 5b)

Response times measured across 3 cache `MISS` requests (after `PATCH /api/v1/hubs/:id` cache invalidation) and 3 cache `HIT` requests:

| Request # | `X-Cache: MISS` Time (ms) | `X-Cache: HIT` Time (ms) |
| --- | --- | --- |
| Run 1 | `5.53 ms` | `0.72 ms` |
| Run 2 | `1.17 ms` | `0.52 ms` |
| Run 3 | `1.05 ms` | `0.42 ms` |
| **Average** | **`2.58 ms`** | **`0.55 ms`** |

**Interpretation:** Cache `HIT` responses are served directly from `node-cache` in RAM, avoiding MongoDB query execution and document serialization and reducing average latency by ~78.7% (`2.58 ms` down to `0.55 ms`).

---

## Scaling Analysis (Task 5d)

If SwiftParcel runs **3 backend instances behind a load balancer**, `node-cache` fails because each instance maintains isolated in-memory state—when an agent updates a hub on Instance 1 (`cache.del`), Instances 2 and 3 still serve stale hubs until their local 60-second TTL expires. Likewise, the in-process `EventEmitter` only executes `notificationListener` inside the single Node process that handled `POST /api/v1/parcels`, so notifications are lost if that process crashes and cannot be distributed across workers. To maintain a **stateless service design** where any instance can handle any request safely, replace `node-cache` with a shared distributed cache (**Redis**) and replace the in-process `EventEmitter` with a durable message broker/job queue (**BullMQ on Redis** or **RabbitMQ**).
