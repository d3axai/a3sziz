// Only public values may reach the browser. Never serialize process.env wholesale.
const firstSet = (...values: Array<string | undefined>) =>
  values.find(value => Boolean(value)) ?? "";

export function publicPlatformConfig(env: NodeJS.ProcessEnv = process.env) {
  return {
    projectId: firstSet(env.MANUS_PROJECT_ID, env.AZIZ_PROJECT_NEON_PROJECT_ID),
    oauthPortalUrl: env.MANUS_OAUTH_PORTAL_URL ?? "",
    apiUrl: env.MANUS_API_URL ?? "",
    apiBrowserKey: env.MANUS_API_BROWSER_KEY ?? "",
    neonAuthUrl: firstSet(
      env.AZIZ_PROJECT_VITE_NEON_AUTH_URL,
      env.AZIZ_PROJECT_NEON_AUTH_BASE_URL
    ),
  };
}

export function publicPlatformScript(env: NodeJS.ProcessEnv = process.env): string {
  const json = JSON.stringify(publicPlatformConfig(env)).replaceAll("<", "\\u003c");
  return `window.__MANUS_CONFIG__=${json};`;
}
