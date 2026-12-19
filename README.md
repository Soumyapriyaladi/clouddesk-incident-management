
# CloudDesk — IT Incident Management System

CloudDesk is a full-stack MERN application developed for the Frigga Cloud Software Developer Intern hiring assessment.

It provides a centralized platform for employees, support agents, and administrators to report, manage, assign, track, and resolve IT incidents through a structured workflow.

The application includes JWT authentication, role-based access control, SLA monitoring, incident comments, activity history, and role-specific dashboards.

## Problem Statement

Organizations often face difficulties managing IT incidents through emails, spreadsheets, and informal communication channels. These approaches can result in delayed resolutions, unclear responsibilities, and limited visibility into incident progress.

CloudDesk addresses these challenges by providing a centralized incident management platform with structured workflows, accountability, priority-based SLA monitoring, and role-based access.

---

## Live Demonstration

- **Frontend:** https://clouddesk-incident-portal.vercel.app
- **Backend API:** https://clouddesk-incident-management.onrender.com/api
- **API Health Check:** https://clouddesk-incident-management.onrender.com/api/health
- **GitHub Repository:** https://github.com/Soumyapriyaladi/clouddesk-incident-management

> The backend may require additional startup time due to Render free-tier cold starts.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, Axios, React Router, Recharts, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| Development Tools | VS Code, Code0, Git, GitHub, PowerShell |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |

---

## Features

### Authentication and Authorization

- User registration and login.
- JWT-based authentication.
- Password hashing using bcryptjs.
- Role-based access control.
- Protected frontend and backend routes.
- Automatic handling of unauthorized sessions.
- Public registration restricted to the employee role.

### Employee Module

- Report new IT incidents.
- View personally reported incidents.
- Edit eligible open incidents.
- Track incident progress.
- Add comments to accessible incidents.
- View personal dashboard statistics.
- Monitor SLA status.

### Support Agent Module

- View assigned and personally reported incidents.
- Start working on assigned incidents.
- Update incident status.
- Add resolution notes.
- Communicate through incident comments.
- Monitor assigned workload and SLA performance.

### Administrator Module

- View and manage all incidents.
- Assign and reassign incidents to support agents.
- Manage employee and agent roles.
- Monitor incident workload.
- Close resolved incidents.
- Delete incidents.
- Access organization-wide dashboard statistics.

### Incident Management

- Incident creation, retrieval, updating, and deletion.
- Priority and category classification.
- Keyword search.
- Status, priority, and category filtering.
- Server-side pagination.
- Incident assignment and reassignment.
- Resolution notes.
- Comments and activity timeline.
- Confirmation dialogs.
- Loading, empty, and error states.

### Dashboard and Analytics

- Role-specific dashboards.
- Total incident count.
- Open and in-progress incidents.
- Completed incidents.
- Resolution rate.
- SLA compliance.
- Priority distribution.
- Category distribution.
- Recent incidents.

---

## Roles and Permissions

| Action | Employee | Agent | Admin |
|---|---|---|---|
| Login | Yes | Yes | Yes |
| Create Incident | Yes | Yes | Yes |
| View Incidents | Own only | Own and assigned | All |
| Edit Incident | Own open incidents | Own open incidents | All |
| Add Comments | Accessible incidents | Accessible incidents | All |
| Assign or Reassign | No | No | Yes |
| Start Progress | No | Assigned only | Yes |
| Resolve Incident | No | Assigned only | Yes |
| Close Incident | No | No | Yes |
| Delete Incident | No | No | Yes |
| Manage Users | No | No | Yes |

Public registration creates employee accounts only. Agent and administrator accounts require authorized provisioning.

---

## Incident Lifecycle

```text
Open
  |
  v
Assigned
  |
  v
In Progress
  |
  v
Resolved
  |
  v
Closed
```

1. An employee reports an incident.
2. An administrator assigns the incident to a support agent.
3. The assigned agent starts working on the incident.
4. The agent resolves the incident with resolution notes.
5. The administrator reviews and closes the incident.

The backend enforces role permissions and valid status transitions.

---

## Service Level Agreement (SLA)

CloudDesk calculates SLA resolution targets based on incident priority.

| Priority | Resolution Target |
|---|---|
| Critical | 4 hours |
| High | 8 hours |
| Medium | 24 hours |
| Low | 72 hours |

SLA calculations consider incident creation time, priority, current status, and resolution timestamp.

This enables users to identify incidents approaching or exceeding their resolution targets.

---

## System Architecture

```mermaid
flowchart TD
    A[Employee / Agent / Admin] --> B[React Frontend]
    B --> C[Axios REST API Requests]
    C --> D[Express.js Backend]
    D --> E[Authentication and Authorization]
    E --> F[Controllers and Business Logic]
    F --> G[Mongoose ODM]
    G --> H[(MongoDB Atlas)]
```

The application follows a modular client-server architecture.

- The React frontend manages user interaction and presentation.
- Express.js exposes REST API endpoints.
- Authentication middleware validates JWT tokens and user permissions.
- Controllers handle application logic.
- Mongoose manages database models and operations.
- MongoDB Atlas provides persistent data storage.

---

## Project Structure

```text
incident-tracker/
├── README.md
├── .gitignore
│
├── client/
│   ├── .env.example
│   ├── package.json
│   ├── index.html
│   ├── public/
│   └── src/
│       ├── api/
│       │   └── axios.js
│       ├── components/
│       │   ├── ConfirmModal.jsx
│       │   └── LoadingSpinner.jsx
│       ├── context/
│       │   └── AuthContext.jsx
│       ├── layouts/
│       │   └── DashboardLayout.jsx
│       ├── pages/
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   ├── Dashboard.jsx
│       │   ├── Incidents.jsx
│       │   ├── NewIncident.jsx
│       │   ├── IncidentDetails.jsx
│       │   └── Users.jsx
│       ├── routes/
│       │   └── ProtectedRoute.jsx
│       ├── styles/
│       ├── utils/
│       ├── App.jsx
│       └── main.jsx
│
└── server/
    ├── .env.example
    ├── package.json
    ├── src/
    │   ├── app.js
    │   ├── server.js
    │   ├── config/
    │   │   └── db.js
    │   ├── controllers/
    │   │   ├── authController.js
    │   │   ├── dashboardController.js
    │   │   ├── incidentController.js
    │   │   └── userController.js
    │   ├── middleware/
    │   │   └── authMiddleware.js
    │   ├── models/
    │   │   ├── User.js
    │   │   └── Incident.js
    │   ├── routes/
    │   │   ├── authRoutes.js
    │   │   ├── dashboardRoutes.js
    │   │   ├── incidentRoutes.js
    │   │   └── userRoutes.js
    │   └── utils/
    │       └── sla.js
    └── tests/
        └── api.test.js
```

---

## Database Design

### User Collection

Stores user information and authentication details.

- Name
- Email
- Hashed password
- Role

### Incident Collection

Stores incident information and workflow data.

- Title
- Description
- Category
- Priority
- Status
- Reporting user
- Assigned agent
- Resolution notes
- Comments
- Activity timeline
- Creation and update timestamps
- Resolution timestamp

User references associate incidents with their reporting users and assigned support agents.

---

## Setup and Installation

### Prerequisites

- Node.js v24 LTS recommended
- npm
- Git
- MongoDB Atlas account or local MongoDB instance
- Visual Studio Code recommended

### 1. Clone the Repository

```bash
git clone https://github.com/Soumyapriyaladi/clouddesk-incident-management.git

cd clouddesk-incident-management
```

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Configure Backend Environment Variables

Create a `.env` file inside the `server` directory using `.env.example` as a reference.

```env
MONGO_URI=your_mongodb_connection_string
PORT=5000
CLIENT_URL=http://localhost:5173
JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

Use a secure JWT secret of at least 32 bytes.

Never commit actual database credentials or authentication secrets to GitHub.

### 4. Install Frontend Dependencies

```bash
cd ../client
npm install
```

### 5. Configure Frontend Environment Variables

Create a `.env` file inside the `client` directory.

```env
VITE_API_URL=http://localhost:5000/api
```

### 6. Start the Backend

Open a terminal from the project root.

```bash
cd server
npm run dev
```

Backend URL: http://localhost:5000

Health Check: http://localhost:5000/api/health

### 7. Start the Frontend

Open another terminal from the project root.

```bash
cd client
npm run dev
```

Frontend URL: http://localhost:5173

### 8. Access the Application

Open the frontend URL in your browser.

Register a new employee account or sign in using an existing account.

---

## API Documentation

Local Base URL:

```text
http://localhost:5000/api
```

Production Base URL:

```text
https://clouddesk-incident-management.onrender.com/api
```

Protected endpoints require an authorization header.

```http
Authorization: Bearer <JWT_TOKEN>
```

### Health Check

| Method | Endpoint | Description |
|---|---|---|
| GET | /health | Check backend service health |

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/register | Register an employee |
| POST | /auth/login | Authenticate user |
| GET | /auth/me | Retrieve authenticated user |

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | /dashboard/stats | Retrieve role-specific dashboard statistics |

### Incident Management

| Method | Endpoint | Description |
|---|---|---|
| POST | /incidents | Create an incident |
| GET | /incidents | List accessible incidents |
| GET | /incidents/:id | Retrieve incident details |
| PATCH | /incidents/:id | Update incident details |
| PATCH | /incidents/:id/assign | Assign or reassign an incident |
| PATCH | /incidents/:id/status | Update incident status |
| POST | /incidents/:id/comments | Add an incident comment |
| DELETE | /incidents/:id | Delete an incident |

Supported incident query parameters:

- search
- status
- priority
- category
- page
- limit

### User Management

| Method | Endpoint | Description |
|---|---|---|
| GET | /users | Retrieve users |
| GET | /users/agents | Retrieve support agents |
| PATCH | /users/:id/role | Update eligible user roles |

User management endpoints are restricted to administrators.

---

## Security and Validation

The application implements:

- Password hashing using bcryptjs.
- JWT-based authentication.
- Role-based authorization.
- Incident ownership verification.
- Protected API endpoints.
- Input validation.
- Centralized error handling.
- Restricted incident status transitions.
- Environment-based configuration.
- CORS configuration.
- Protection against unauthorized role escalation.
- Environment files excluded from version control.

---

## Testing and Validation

CloudDesk was tested using PowerShell REST API requests, browser-based testing, and MongoDB Atlas database verification.

### Functional Testing Results

| Test Case | Expected Result | Status |
|---|---|---|
| User Registration | Employee account created | Passed |
| User Login | Valid JWT returned | Passed |
| Authentication Verification | User details retrieved | Passed |
| Role Escalation Prevention | Public registration restricted to employee | Passed |
| Incident Creation | Incident created with Open status | Passed |
| Incident Retrieval | Authorized incidents displayed | Passed |
| Incident Ownership | Unauthorized incident access rejected | Passed |
| Unauthorized Assignment | Employee assignment request rejected | Passed |
| Database Connectivity | MongoDB connection established | Passed |
| Backend Deployment | Render service starts successfully | Passed |
| API Health Check | Successful health response | Passed |
| Frontend Deployment | Application loads on Vercel | Passed |
| Production Authentication | Employee login successful | Passed |
| Production Dashboard | Dashboard statistics retrieved | Passed |
| Production Incident Lifecycle | Complete employee-agent-admin workflow | Pending final verification |

### Backend Testing

```bash
cd server
npm test
```

### Frontend Lint and Build Verification

```bash
cd client
npm run lint
npm run build
npm run preview
```

---

## AI Development Experience — Code0

During the development of CloudDesk, I used the Code0 VS Code extension to assist with application planning, implementation, debugging, and code improvement.

I independently reviewed generated suggestions, tested API responses, verified database operations, and corrected implementation issues.

### 1. Backend Architecture and Project Setup

- **Task:** Establish a modular Express.js backend.
- **Code0 Assistance:** Assisted in creating the project structure, database configuration, middleware, and centralized error handling.
- **Independent Verification:** Verified server startup, MongoDB connectivity, environment configuration, and the health API.
- **Outcome:** A functional and maintainable backend foundation.

### 2. Authentication and Role-Based Access Control

- **Task:** Implement registration, login, and authorization.
- **Code0 Assistance:** Assisted in developing the user model, authentication controllers, JWT middleware, and protected routes.
- **Independent Verification:** Tested authentication and unauthorized access using PowerShell and MongoDB Atlas.
- **Outcome:** Functional authentication with role-specific access controls.

### 3. Incident Management APIs

- **Task:** Develop incident creation, retrieval, updating, assignment, status transitions, and deletion.
- **Code0 Assistance:** Assisted in implementing the incident model, controllers, API routes, and validation logic.
- **Independent Verification:** Tested incident operations, ownership restrictions, assignment, and status transitions.
- **Outcome:** A structured incident management workflow with role-specific permissions.

### 4. Search, Filtering, and Pagination

- **Task:** Improve incident retrieval and usability.
- **Code0 Assistance:** Assisted in implementing keyword search, query filters, pagination, and safe regular expression handling.
- **Independent Verification:** Reviewed query handling and tested incident retrieval and employee-specific data access.
- **Outcome:** Improved incident discovery while maintaining access restrictions.

### 5. Debugging and Code Quality Improvement

- **Task:** Identify and resolve backend implementation issues.
- **Code0 Assistance:** Assisted with reviewing authentication middleware, validation logic, error handling, and controller implementation.
- **Independent Verification:** Investigated runtime errors, corrected middleware compatibility issues, and repeated API tests.
- **Outcome:** Improved application reliability and understanding of the backend implementation.

### Responsible AI Usage

Code0 was used as a development assistant rather than a replacement for independent engineering decisions.

Generated suggestions were reviewed before acceptance. Terminal-based API testing, browser testing, MongoDB Atlas inspection, and manual debugging were used to validate the implementation.

When Code0 usage limits were reached, development continued through manual implementation and additional development assistance.

---

## Deployment

### Backend — Render

- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`
- Environment: Production

Required environment variables:

- MONGO_URI
- JWT_SECRET
- JWT_EXPIRES_IN
- CLIENT_URL
- NODE_ENV

### Frontend — Vercel

- Root directory: `client`
- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`

Production environment variable:

```env
VITE_API_URL=https://clouddesk-incident-management.onrender.com/api
```

The deployed frontend communicates with the Render backend, which connects to MongoDB Atlas.

SPA fallback routing is required to support direct navigation and page refreshes on client-side routes.

---

## Application Demonstration

Explore the deployed application:

https://clouddesk-incident-portal.vercel.app

The application demonstrates authentication, role-specific dashboards, incident reporting, incident assignment, status management, SLA monitoring, and administrative user management.

---

## Known Limitations

- Render free-tier cold starts may cause an initial response delay.
- The hosted application requires an active internet connection.
- Production scalability and high-concurrency performance have not been formally benchmarked.
- The application is designed as a functional assessment project rather than a complete enterprise-grade IT service management platform.

---

## Future Enhancements

- Email and push notifications.
- File attachments for incident evidence.
- WebSocket-based real-time updates.
- Advanced analytics and downloadable reports.
- Expanded automated testing.
- CI/CD pipelines.
- Enterprise single sign-on integration.

---

## Developer

**Soumya Priya Ladi**

B.Tech — Computer Science and Engineering

GITAM University

- GitHub: https://github.com/Soumyapriyaladi
- LinkedIn: https://www.linkedin.com/in/soumya-priya-ladi-778243293

---

## Acknowledgements

Developed as part of the Frigga Cloud Software Developer Intern technical assessment, with a focus on full-stack development, maintainable architecture, application security, testing, and responsible AI-assisted development using Code0.

---

## Application Screenshots

### 1. Employee Dashboard
Personal incident statistics, resolution rate and SLA monitoring.

![Employee Dashboard](screenshots/employee-dashboard.png)

### 2. Dashboard Analytics
Incident distribution by status, priority and category.

![Dashboard Analytics](screenshots/dashboard-analytics.png)

### 3. Incident Reporting
Incident submission with category, priority and SLA targets.

![Report Incident](screenshots/report-incident.png)

### 4. Employee Incident List
Personal incident tracking with search and filtering.

![Incident List](screenshots/incident-list.png)

### 5. Incident Lifecycle
Workflow from incident creation to closure.

![Incident Lifecycle](screenshots/incident-lifecycle.png)

### 6. Incident Details and Resolution
Detailed incident information and resolution notes.

![Incident Details](screenshots/incident-details.png)

### 7. Admin Dashboard
Organization-wide incident monitoring and SLA statistics.

![Admin Dashboard](screenshots/admin-dashboard.png)

### 8. Admin Incident Management
Centralized incident tracking and management.

![Admin Incidents](screenshots/admin-incidents.png)

### 9. User Management
Role-based user administration and support agent management.

![User Management](screenshots/user-management.png)

### 10. SLA At Risk
Visual warnings for incidents approaching their SLA deadline.

![SLA At Risk](screenshots/sla-at-risk.png)

### 11. SLA Breached
Identification of overdue incidents.

![SLA Breached](screenshots/sla-breached.png)

### 12. Activity Timeline and Agent Assignment
Incident creation history, support agent assignment and administrative controls.

![Activity Timeline](screenshots/activity-timeline.png)

---

## Final Automated Test Results

| Verification | Result |
|---|---|
| Backend Automated Tests | 7/7 Passed |
| Failed Tests | 0 |
| Automated Test Pass Rate | 100% |
| Frontend Lint Errors | 0 |
| Frontend Lint Warnings | 0 |
| Production Build | Successful |
| Build Time | 2.28 seconds |

All seven automated backend tests passed successfully.

The frontend passed lint validation and completed the
production build successfully.

A non-blocking JavaScript bundle size warning was observed.
Code splitting is planned as a future performance optimization.
