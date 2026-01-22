Validation checklist - Phase 3

Prerequisites:
- `backend/.env` configured with DB credentials and `JWT_SECRET`
- server running (`npm run dev` from backend)

Tests (use curl or Postman):

1) List tasks (fresh user)
- Request: GET /api/users/me/lifestyle/tasks
- Expect: 200 and an array (empty if no tasks)

2) Create task
- Request: POST /api/users/me/lifestyle/tasks
- Body JSON example: { "title":"Drink water","time":"08:00","priority":"low" }
- Expect: 201 and created task object with `id` and `user_id`

3) Bulk update tasks
- Request: PUT /api/users/me/lifestyle/tasks
- Body: JSON array of tasks (each with id/title/time/priority/completed)
- Expect: 200 and full list of tasks after update

4) Delete task
- Request: DELETE /api/users/me/lifestyle/tasks/:id
- Expect: 204 on success

5) Create notification schedule
- Request: POST /api/users/me/notifications/schedules
- Body JSON example: { "scheduled_at":"2026-01-15T09:00:00Z", "payload": { "title":"Drink water","taskId":"task-..." } }
- Expect: 201 and created schedule object

6) List schedules
- Request: GET /api/users/me/notifications/schedules
- Expect: 200 and array of schedules

7) Cancel schedule
- Request: DELETE /api/users/me/notifications/schedules/:id
- Expect: 200 and schedule with `status` set to `canceled`

8) Edge cases
- Invalid JWT -> 401 on protected endpoints
- Malformed request body -> 400

Example curl snippets:

```bash
# list tasks
curl -H "Authorization: Bearer <ACCESS_TOKEN>" http://localhost:5000/api/users/me/lifestyle/tasks

# create task
curl -X POST -H "Content-Type: application/json" -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '{"title":"Morning stretch","time":"07:30","priority":"medium"}' \
  http://localhost:5000/api/users/me/lifestyle/tasks

# bulk update
curl -X PUT -H "Content-Type: application/json" -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '[{"id":"task-abc","title":"Drink water","completed":true}]' \
  http://localhost:5000/api/users/me/lifestyle/tasks

# schedule
curl -X POST -H "Content-Type: application/json" -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '{"scheduled_at":"2026-01-15T09:00:00Z","payload":{"title":"Drink water"}}' \
  http://localhost:5000/api/users/me/notifications/schedules
```
