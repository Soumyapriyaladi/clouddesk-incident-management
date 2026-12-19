# CloudDesk — IT Incident Management System

A full-stack **MERN** (MongoDB, Express, React, Node.js) IT incident management platform built for the **Frigga Cloud Software Developer Intern** hiring assessment. CloudDesk enables employees, support agents, and administrators to report, triage, assign, track, comment on, resolve, and close IT incidents with role-based access control, real-time SLA tracking, and complete activity auditing.

---

## Features

### Authentication & Role-Based Access Control (RBAC)
- JWT authentication (`HS256`) with password hashing (`bcryptjs`) and token expiration handling.
- Public registration strictly assigns the `employee` role.
- Protected backend routes (`protect` and `restrictTo` middleware) and frontend route guards (`ProtectedRoute`).
- Automatic `401` session expiration handling and logout.

### Roles & Permissions

| Action | Employee | Agent | Admin |
| :--- | :---: | :---: | :---: |
| Register & Login | Yes | Yes | Yes |
| Create Incident | Yes | Yes | Yes |
| View Incidents | Own only | Own + Assigned | All |
| Edit Incident Details | Own (`Open` only) | Own (`Open` only) | All |
| Comment on Accessible Incident | Yes | Yes | Yes |
| Assign / Reassign Incident | No | No | Yes (`Open`, `Assigned`, `In Progress`) |
| Start Progress (`Assigned → In Progress`) | No | Assigned only | Yes |
| Resolve with Notes (`In Progress → Resolved`) | No | Assigned only | Yes |
| Close Incident (`Resolved → Closed`) | No | No | Yes |
| Delete Incident | No | No | Yes |
| View Users & Manage Roles | No | No | Yes |

### Core Modules
- **Role-Specific Dashboards**: Tailored KPI cards, quick-action summary strips, live SLA health overview, status breakdown bars, priority distribution bar chart (Recharts), category tiles, and clickable recent incidents table.
- **Incident Listing**: Debounced search (title/description), status, priority, and category filters, URL query-param synchronization, server-side pagination, SLA badges, loading/empty/error states.
- **New Incident Creation**: Inline form validation, character counters, and dynamic SLA resolution target preview based on priority.
- **Incident Details Page**: Full ticket metadata, visual 5-step lifecycle stepper, description, resolution notes, **real-time comments**, chronological **activity timeline** with audit diffs, role-gated editing modal, admin agent assignment/reassignment dropdown, status workflow modals, and confirmation modals for closing/deleting.
- **Admin User Management**: Summary counts by role, search and role filter, live reported/assigned/active incident workload per user, safe role promotion (`employee → agent`) and safe demotion (`agent → employee`, blocked while active incidents are assigned).
- **Dynamic SLA Tracking**: Real-time calculation from creation timestamp, priority target, status, and resolution timestamp — works seamlessly for both existing and new database records without requiring schema migrations:
  - **Critical**: 4 hours
  - **High**: 8 hours
  - **Medium**: 24 hours
  - **Low**: 72 hours

---

## Architecture & Project Structure

```text
incident-tracker/
├── .gitignore
├── README.md
├── client/                     # React 19 + Vite frontend
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── api/axios.js        # Axios instance with JWT & 401 interceptor
│       ├── components/         # ConfirmModal, LoadingSpinner
│       ├── context/AuthContext.jsx
│       ├── layouts/DashboardLayout.jsx
│       ├── pages/
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   ├── Dashboard.jsx
│       │   ├── Incidents.jsx
│       │   ├── NewIncident.jsx
│       │   ├── IncidentDetails.jsx
│       │   └── Users.jsx
│       ├── routes/ProtectedRoute.jsx
│       ├── styles/incidents.css
│       ├── utils/              # sla.js, formatters.js
│       ├── App.jsx
│       ├── IncidentDetails.css
│       ├── index.css
│       └── main.jsx
└── server/                     # Node.js + Express 5 + Mongoose 9 backend
    ├── .env.example
    ├── .gitignore
    ├── package.json
    └── src/
        ├── app.js              # Express app, CORS, routes, error middleware
        ├── server.js           # Env validation, DB connect, HTTP server
        ├── config/db.js        # MongoDB Atlas connection
        ├── controllers/        # auth, dashboard, incident, user controllers
        ├── middleware/authMiddleware.js
        ├── models/             # User.js, Incident.js (with timeline & comments)
        ├── routes/             # auth, dashboard, incident, user routes
        └── utils/sla.js        # Priority-based SLA calculator
```

---

## Setup Instructions

### Prerequisites
- **Node.js** v18+ (v20+ recommended)
- **npm** v9+
- **MongoDB Atlas** cluster (or local MongoDB instance)

### 1. Clone & Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure Environment Variables

Copy the example environment files and fill in your credentials (never commit `.env` files):

**Backend (`server/.env`):**
```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<dbname>?retryWrites=true&w=majority
PORT=5000
CLIENT_URL=http://localhost:5173
JWT_SECRET=<at_least_32_byte_random_secret>
JWT_EXPIRES_IN=7d
NODE_ENV=development
```
> Note: `CLIENT_URL` also supports comma-separated origins (e.g., `http://localhost:5173,https://your-frontend.vercel.app`). `JWT_SECRET` must be at least 32 bytes.

**Frontend (`client/.env`):**
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Run the Application

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — Frontend Dev Server (http://localhost:5173)
cd client
npm run dev
```

---

## API Documentation

Base URL: `http://localhost:5000/api`  
Protected endpoints require header: `Authorization: Bearer <JWT_TOKEN>`.

### Health
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Server health check |

### Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new employee account |
| `POST` | `/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/auth/me` | Protected | Retrieve currently authenticated user |

### Dashboard
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/dashboard/stats` | All roles | Role-scoped stats, SLA metrics, role summary, and 5 recent incidents |

### Incidents
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/incidents` | All roles | Create a new incident (`Open` status) |
| `GET` | `/incidents` | All roles | List accessible incidents (`?search=&status=&priority=&category=&page=&limit=`) |
| `GET` | `/incidents/:id` | Authorized viewer | Get incident details with timeline, comments, and SLA |
| `PATCH` | `/incidents/:id` | Admin or owner (`Open`) | Update `title`, `description`, `category`, `priority` |
| `PATCH` | `/incidents/:id/assign` | Admin only | Assign/reassign to a support agent |
| `PATCH` | `/incidents/:id/status` | Assigned Agent / Admin | Transition lifecycle (`In Progress`, `Resolved` with notes, `Closed` admin-only) |
| `POST` | `/incidents/:id/comments` | Authorized viewer | Add a comment (also logged on timeline) |
| `DELETE` | `/incidents/:id` | Admin only | Permanently delete an incident |

### Users (Admin Only)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/users` | Admin only | List users with incident counts (`?role=&search=`) |
| `GET` | `/users/agents` | Admin only | List all support agents |
| `PATCH` | `/users/:id/role` | Admin only | Update role (`employee ↔ agent`; blocks demotion if active incidents are assigned) |

---

## Testing & Build Verification

### Backend Syntax & Integration Tests
```bash
# Run backend syntax checks & integration verification
cd server
npm test
```

### Frontend Lint & Production Build
```bash
cd client
npm run lint
npm run build
npm run preview
```

---

## Deployment Readiness

- **Backend (Render / Railway / Fly.io)**:
  - Root directory: `server`
  - Build command: `npm install`
  - Start command: `npm start`
  - Set `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL` (your deployed frontend origin), and `NODE_ENV=production`.
- **Frontend (Vercel / Netlify)**:
  - Root directory: `client`
  - Build command: `npm run build`
  - Output directory: `dist`
  - Set `VITE_API_URL` to your deployed backend API URL (e.g., `https://your-api.onrender.com/api`).
  - Configure SPA fallback rewrite (`/* -> /index.html`) so deep links like `/incidents/:id` work on refresh.
