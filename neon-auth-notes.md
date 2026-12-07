# Neon Auth references

- https://neon.com/docs/auth/authentication-flow — Managed Better Auth uses `createAuthClient`; `signIn.email` and `signIn.social`; sessions provide an access token; JWT `sub` identifies the auth user.
- https://neon.com/docs/auth/guides/setup-oauth — `signIn.social({ provider, callbackURL })`; callbackURL must be a trusted domain; provider callback is managed by Neon Auth.
- https://www.npmjs.com/package/@neondatabase/auth — `createAuthClient(url)`, `signIn.social`, `getSession`, `signOut`, and `getJWTToken` APIs.
- https://better-auth.com/docs/plugins/jwt — verify service JWTs with a remote JWKS URL using `jose`.
