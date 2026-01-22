Validation checklist - Phase 5

Prerequisites:
- `backend/.env` configured with DB credentials and `JWT_SECRET`
- server running (`npm run dev` from backend)

Tests (use curl or Postman):

1) Create post
- POST /api/community/posts
- Body example: { "content":"Hello world","category":"lifestyle","media":null }
- Expect: 201 and created post with `id` and `user_id`

2) List posts (feed)
- GET /api/community/posts?page=1&limit=20
- Expect: 200 and array of posts

3) Get post
- GET /api/community/posts/:id -> 200 and post object

4) Update post
- PATCH /api/community/posts/:id (owner only)
- Expect: 200 and updated post

5) Delete post
- DELETE /api/community/posts/:id (owner only) -> 204 and post hidden

6) React to post
- POST /api/community/posts/:id/reactions with body { "type":"like" }
- Expect: 201 and reaction created
- Re-post same reaction -> should remove (toggle) and return removed:true

7) List reactions
- GET /api/community/posts/:id/reactions -> 200 and array

8) Report post
- POST /api/community/reports with body { "postId":"...","reasonCode":"spam","details":"..." }
- Expect: 201 and report record

Edge cases:
- Invalid JWT -> 401
- Forbidden update/delete when not owner -> 403
- Missing fields -> 400

Example curls in `backend/README_PHASE5.md`.
