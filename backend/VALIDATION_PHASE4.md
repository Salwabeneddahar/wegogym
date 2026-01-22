Validation checklist - Phase 4

Prerequisites:
- `backend/.env` configured with DB credentials and `JWT_SECRET`
- server running (`npm run dev` from backend)

Tests (use curl or Postman):

Meals
1) List meals
- GET /api/users/me/meals -> expect 200 and array

2) Create meal
- POST /api/users/me/meals
- Body example: { "name":"Salad","calories":350, "notes":"Lunch", "meal_time":"2026-01-10T12:30:00Z" }
- Expect: 201 and created meal with `id` and `user_id`

3) Add meal image metadata
- POST /api/users/me/meals/:id/images
- Body example: { "filename":"salad.jpg","url":"https://cdn.example/salad.jpg","mime_type":"image/jpeg","size_bytes":123456 }
- Expect: 201 and image metadata persisted

4) Get meal images
- GET /api/users/me/meals/:id/images -> 200 and array

5) Get / update / delete meal -> standard REST expectations (200/201/204)

Hydration
1) Add hydration
- POST /api/users/me/hydration
- Body: { "amount_ml":250, "logged_at":"2026-01-10T08:00:00Z" }
- Expect: 201 and persisted record

2) List hydration
- GET /api/users/me/hydration -> 200 and array

3) Delete hydration
- DELETE /api/users/me/hydration/:id -> 204

Nutrition targets
1) GET targets -> 200 and defaults when none
2) POST targets -> create/update and return saved object

Edge cases
- Invalid JWT -> 401
- Missing required fields -> 400

Example curls in README_PHASE4.md
