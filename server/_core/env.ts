// Platform values are read at use time so Vercel integration variables work without copying secrets.
const firstSet = (...values: Array<string | undefined>) => values.find((value) => Boolean(value)) ?? "";

export const ENV = {
  get appId() { return firstSet(process.env.MANUS_PROJECT_ID, process.env.AZIZ_PROJECT_NEON_PROJECT_ID); },
  get cookieSecret() { return process.env.MANUS_JWT_SECRET ?? ""; },
  get databaseUrl() {
    return firstSet(
      process.env.DATABASE_URL,
      process.env.AZIZ_PROJECT_DATABASE_URL,
      process.env.AZIZ_PROJECT_POSTGRES_URL,
      process.env.AZIZ_PROJECT_DATABASE_URL_UNPOOLED,
    );
  },
  get oAuthServerUrl() { return process.env.MANUS_OAUTH_API_URL ?? ""; },
  get ownerOpenId() { return firstSet(process.env.OWNER_OPEN_ID, process.env.AZIZ_PROJECT_OWNER_OPEN_ID); },
  get ownerEmail() { return firstSet(process.env.OWNER_EMAIL, process.env.AZIZ_PROJECT_OWNER_EMAIL).toLowerCase(); },
  get neonAuthBaseUrl() { return firstSet(process.env.AZIZ_PROJECT_NEON_AUTH_BASE_URL, process.env.AZIZ_PROJECT_VITE_NEON_AUTH_URL); },
  get neonAuthJwksUrl() { return process.env.AZIZ_PROJECT_NEON_AUTH_JWKS_URL ?? ""; },
  get isProduction() { return process.env.NODE_ENV === "production"; },
  get forgeApiUrl() { return process.env.MANUS_API_URL ?? ""; },
  get forgeApiKey() { return process.env.MANUS_API_KEY ?? ""; },
};
