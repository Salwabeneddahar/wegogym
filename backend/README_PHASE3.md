Phase 3 - Lifestyle Tasks & Notifications

What this delivers

- Lifestyle task CRUD APIs: create, list, update (bulk), delete per-user.
- Notification schedule persistence: create/list/cancel server-side schedules.
- Sequelize models: `LifestyleTask`, `NotificationSchedule`.
- SQL migrations: `006_create_lifestyle_tasks.sql`, `007_create_notification_schedules.sql`.

Setup

1. Ensure `backend/.env` exists and contains DB credentials and `JWT_SECRET`.
2. From `backend/` run:

```powershell
npm install
npm run dev
```

3. Alternatively apply SQL migrations in `backend/migrations/` to your MySQL instance.

Endpoints (protected - require Authorization: Bearer <accessToken>)

Lifestyle tasks
- GET  /api/users/me/lifestyle/tasks           -> list tasks for authenticated user
- POST /api/users/me/lifestyle/tasks           -> create task (body = task partial)
- PUT  /api/users/me/lifestyle/tasks           -> bulk upsert tasks (body = array of tasks)
- DELETE /api/users/me/lifestyle/tasks/:id     -> delete task

Notification schedules
- GET  /api/users/me/notifications/schedules   -> list schedules for user
- POST /api/users/me/notifications/schedules  -> create schedule (body = { scheduled_at, payload })
- DELETE /api/users/me/notifications/schedules/:id -> cancel schedule (sets status=canceled)

Notes
- No push or external provider integrations are included; schedules are persisted and can be read/managed via the API. A background scheduler can read `notification_schedules` and dispatch when ready (not included by default).
- API contracts mirror the `apiService` semantics used by the frontend facades (get/save/update lifestyle tasks).

