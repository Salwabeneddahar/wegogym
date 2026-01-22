Phase 2 - User Data & Personalization

What this delivers

- `user_preferences` API: get/update per-user personalization settings.
- `user_metrics` API: read user summary/dashboard metrics.
- Sequelize models: `UserPreference`, `UserMetric`.
- SQL migrations: `004_create_user_preferences.sql`, `005_create_user_metrics.sql`.

Setup

1. Ensure `backend/.env` exists and contains DB credentials (same as Phase 1).
2. From `backend/` run:

```powershell
npm install
# either run the server (auto-sync) or apply SQL migrations manually
npm run dev
```

3. To apply migrations manually, run the SQL files against your MySQL instance (use Workbench or CLI).

Endpoints (protected - require Authorization: Bearer <accessToken>)

- GET /api/users/me/preferences  -> returns user preference object (defaults if not set)
- PATCH /api/users/me/preferences -> update or create preferences
- GET /api/users/me/summary -> returns user info + metrics for dashboard

Notes

- All endpoints are backend-only; frontend integration uses the existing `apiService` facade (no frontend code changed).
- Persisted preferences/metrics use `user_id` FK to `users.id` and cascade on delete.

