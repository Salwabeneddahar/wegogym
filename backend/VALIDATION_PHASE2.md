Validation checklist - Phase 2

Prerequisites:
- backend/.env configured with DB credentials and JWT_SECRET
- server running (`npm run dev` from backend)

Tests (use curl or Postman):

1) Get preferences (fresh user)
- Request: GET /api/users/me/preferences
- Expect: 200 and a JSON object with defaults when no prefs exist

2) Update preferences
- Request: PATCH /api/users/me/preferences
- Body JSON example: { "coaching_level": "intermediate", "voice_enabled": true }
- Expect: 200 (or 201 on create) and returned object reflecting changes

3) Get summary
- Request: GET /api/users/me/summary
- Expect: 200 and JSON containing `user` and `metrics` keys

4) Data persistence
- Re-run GET /api/users/me/preferences and verify the values persisted
- Check DB tables `user_preferences` and `user_metrics` for rows

5) Edge cases
- Invalid JWT -> 401 on protected endpoints
- Non-existent user -> endpoints should return sensible defaults (no 500)

Example curl (replace tokens/URLs):

```bash
# get preferences
curl -H "Authorization: Bearer <ACCESS_TOKEN>" http://localhost:5000/api/users/me/preferences

# update
curl -X PATCH -H "Content-Type: application/json" -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '{"coaching_level":"advanced","voice_enabled":false}' \
  http://localhost:5000/api/users/me/preferences

# summary
curl -H "Authorization: Bearer <ACCESS_TOKEN>" http://localhost:5000/api/users/me/summary
```
