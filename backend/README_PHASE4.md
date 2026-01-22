Phase 4 - Nutrition & Hydration

What this delivers

- Meal logs CRUD (store metadata) and meal image metadata endpoints (no file storage implementation - only metadata accepted)
- Hydration logs: create/list/delete
- Nutrition targets: get/update per-user
- Sequelize models: `MealLog`, `MealImage`, `HydrationLog`, `NutritionTarget`
- SQL migrations: `008_create_meal_logs.sql`, `009_create_hydration_and_nutrition.sql`

Setup

1. Ensure `backend/.env` contains DB creds and `JWT_SECRET`.
2. From `backend/` run:

```powershell
npm install
npm run dev
```

3. Alternatively apply SQL migrations in `backend/migrations/` to your MySQL instance.

Endpoints (protected - require Authorization: Bearer <accessToken>)

Meals
- GET  /api/users/me/meals
- POST /api/users/me/meals
- GET  /api/users/me/meals/:id
- PATCH /api/users/me/meals/:id
- DELETE /api/users/me/meals/:id
- POST /api/users/me/meals/:id/images  (body contains image metadata: filename, url, mime_type, size_bytes)
- GET  /api/users/me/meals/:id/images

Hydration
- GET  /api/users/me/hydration
- POST /api/users/me/hydration
- DELETE /api/users/me/hydration/:id

Nutrition targets
- GET  /api/users/me/nutrition/targets
- POST /api/users/me/nutrition/targets  (creates or updates targets)

Notes

- No AI analysis or image content processing is included.
- Image uploads are out-of-scope; the API accepts/stores image metadata only (URL, filename, mime_type, size).
- Frontend `apiService` contracts remain unchanged; these endpoints are named to match existing client calls.
