Phase 5 - Community & Social

What this delivers

- Posts CRUD (create, list, read, update, soft-delete)
- Reactions: add/remove reaction types (likes/emojis)
- Reports: report a post and list reports for review
- Sequelize models: `Post`, `Reaction`, `PostReport`
- SQL migration: `010_create_community_tables.sql`

Setup

1. Ensure `backend/.env` contains DB creds and `JWT_SECRET`.
2. From `backend/` run:

```powershell
npm install
npm run dev
```

3. Or apply the migration `backend/migrations/010_create_community_tables.sql` to your MySQL instance.

Endpoints (protected - require Authorization: Bearer <accessToken>)

Posts
- GET  /api/community/posts?page=1&limit=20&q=optional -> list feed (polling)
- POST /api/community/posts -> create post
- GET  /api/community/posts/:id -> get single post
- PATCH /api/community/posts/:id -> update post (owner only)
- DELETE /api/community/posts/:id -> soft-delete (owner only)

Reactions
- GET  /api/community/posts/:id/reactions -> list reactions for post
- POST /api/community/posts/:id/reactions -> toggle reaction for current user (body: { type: 'like'|'heart'|... })

Reports
- POST /api/community/reports -> report a post (body: { postId, reasonCode, details })
- GET  /api/community/reports -> list reports (admin)

Notes

- No socket or real-time layer included; feed is poll-based via `GET /api/community/posts`.
- Reactions are per-user; toggling the same type removes it.
- Reports are persisted for manual moderation workflows.
