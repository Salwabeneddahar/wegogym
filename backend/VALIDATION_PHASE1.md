Validation Checklist — Phase 1

Before approving Phase 1, verify the following items:

- [ ] Database connection: server starts and `✅ Database connection established successfully` appears in logs.
- [ ] Tables created: `users`, `sessions`, `platform_status` exist in the configured DB.
- [ ] Register: can create a new user and receive `accessToken` and `refreshToken`.
- [ ] Login: existing user can login and receive tokens.
- [ ] Protected endpoint: `/api/users/me` returns profile when `Authorization: Bearer <accessToken>` is supplied.
- [ ] Update profile: PATCH `/api/users/me` updates allowed fields and returns new profile.
- [ ] Refresh: POST `/api/auth/refresh` with valid refresh token returns a new access token.
- [ ] Logout: POST `/api/auth/logout` invalidates refresh token and subsequent refresh attempts fail.
- [ ] Platform status: GET `/api/platform/status` returns default status or DB value.
- [ ] No secrets in frontend: verify `JWT_SECRET` and DB credentials are only in backend `.env` and not exposed to frontend bundle.
- [ ] Error handling: invalid credentials return 401 and missing fields return 400.
- [ ] Security: password hashes stored (not plaintext) in `users.password_hash`.

Optional checks
- [ ] Run SQL migration scripts manually and verify schema matches.
- [ ] Attempt concurrent logins and validate session creation.
