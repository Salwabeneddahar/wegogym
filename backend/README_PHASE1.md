Phase 1 — Core Identity & Session

This document describes how to run and test the Phase 1 backend work (authentication, user profile, session handling, platform status).

Prerequisites
- Node.js >=18
- MySQL server (XAMPP) running and accessible
- Create a `.env` file under `backend/` (example below)

Example `.env` (backend/.env)
```
PORT=5000
NODE_ENV=development
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=wegogym
DB_DIALECT=mysql
FRONTEND_URL=http://localhost:5173
JWT_SECRET=supersecret_change_me
```

Install dependencies
```
cd backend
npm install
```

Run migrations (SQL files provided)
- Either run the SQL files in `backend/migrations/` against your MySQL instance, or rely on automatic sync in `config/database.js` which will call `sequelize.sync()` on startup.

Start server
```
npm run dev
```

Testing endpoints (examples)

1) Register

curl -X POST http://localhost:5000/api/auth/register -H "Content-Type: application/json" -d '{"username":"alice","email":"alice@example.com","password":"pass1234"}'

Expected: 201 response with `accessToken` and `refreshToken`.

2) Login

curl -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d '{"identifier":"alice","password":"pass1234"}'

Expected: 200 response with tokens.

3) Get profile (replace <token> with returned accessToken)

curl -H "Authorization: Bearer <token>" http://localhost:5000/api/users/me

4) Update profile

curl -X PATCH -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d '{"theme":"dark","language":"ru"}' http://localhost:5000/api/users/me

5) Refresh token

curl -X POST http://localhost:5000/api/auth/refresh -H "Content-Type: application/json" -d '{"refreshToken":"<refreshToken>"}'

6) Logout

curl -X POST http://localhost:5000/api/auth/logout -H "Content-Type: application/json" -d '{"refreshToken":"<refreshToken>"}'

7) Platform status

curl http://localhost:5000/api/platform/status

Notes
- All secrets must be set in `.env`.
- The backend uses JWT for access tokens and stores refresh tokens in `sessions` table.
- Migration SQL provided for manual DB setup; the app also attempts to create/sync tables on boot.

Validation checklist is in VALIDATION.md
