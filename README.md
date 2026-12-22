# EventFlow – Live Event & Concert Operations Management Platform

EventFlow is a web-based event operations management platform designed to streamline the planning and management of live events and concerts. It brings event management, artist coordination, vendor management, contract tracking, and financial settlements together in one centralized platform.

## Key Features

- **Dashboard:** Overview of events, vendors, and operational statistics.
- **Event Management:** Create, view, update, and manage live events.
- **Artist Management:** Maintain artist information and coordinate performances.
- **Artist Assignments:** Manage artist assignments across events.
- **Vendor Management:** Maintain vendor records and related information.
- **Contract Management:** Track vendor contracts and approval status.
- **Financial Settlements:** Manage settlement records and approval workflows.
- **Role-Based Access:** Control operations according to user roles.
- **Approval Automation:** Use ServiceNow Flow Designer for contract and financial settlement approvals.

## Technology Stack

### Frontend
- React.js
- TypeScript
- Tailwind CSS
- Vite

### Backend
- Node.js
- Express.js
- REST APIs

### Platform & Automation
- ServiceNow
- ServiceNow Table API
- OAuth 2.0 Authentication
- ServiceNow Flow Designer
- ServiceNow Performance Analytics

## Architecture

EventFlow follows a frontend-backend architecture integrated with ServiceNow.

- **React frontend:** Provides the user interface and interactive modules.
- **Node.js and Express backend:** Handles API requests, authentication, and communication with ServiceNow.
- **ServiceNow:** Manages application data, user roles, and approval workflows.

## Project Structure

```text
EventFlow/
│
├── live-event-frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── auth/
│   │   ├── services/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   └── index.css
│   ├── package.json
│   └── vite.config.ts
│
├── live-event-backend/
│   ├── server.js
│   ├── servicenow.js
│   └── package.json
│
├── .gitignore
└── README.md
```

## Running the Project Locally

### Prerequisites
- Node.js and npm
- A configured ServiceNow instance
- ServiceNow OAuth application credentials

### 1. Clone the Repository

```bash
git clone https://github.com/Saiteja66655/EventFlow.git
cd EventFlow
```

### 2. Configure the Backend

```bash
cd live-event-backend
npm install
```

Create a `.env` file using the environment variables required by the backend configuration. Add your ServiceNow OAuth credentials and other required settings.

Start the backend:

```bash
npm start
```

### 3. Configure the Frontend

Open another terminal:

```bash
cd live-event-frontend
npm install
```

Create a `.env` file and configure the required frontend environment variables, including the ServiceNow instance URL.

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite, usually:

```text
http://localhost:5173
```

## Security

- Environment files and secrets are excluded from version control.
- OAuth credentials must be stored in environment variables.
- Never commit `.env` files, client secrets, passwords, or access tokens.
- Configure appropriate ServiceNow roles and access controls.

## Project Status

The core EventFlow application modules and ServiceNow integration have been implemented. The project is maintained as an ongoing development project.

---

**EventFlow – Bringing Live Event Operations Together.**