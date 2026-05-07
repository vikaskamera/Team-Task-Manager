# Team Task Manager

A full-stack team task manager built with React, Express, and SQLite. It includes user authentication, project tracking, task assignment, priorities, due dates, and a dashboard overview.

## Features

- Register and sign in with JWT authentication
- Create, update, and delete projects
- Create, update, complete, and delete tasks
- Assign tasks to team members by email/name
- Filter tasks by project, status, priority, and search text
- Dashboard summary for active projects, open tasks, overdue work, and completed tasks

## Tech Stack

- React 19 and Vite
- Express 5
- SQLite
- JSON Web Tokens
- bcrypt password hashing

## Getting Started

```bash
npm install
cp .env.example .env
npm run dev
```

The client runs on `http://localhost:5173` and the API runs on `http://localhost:5000`.

## Production

```bash
npm run build
npm start
```

Set `JWT_SECRET` in production before starting the server.
