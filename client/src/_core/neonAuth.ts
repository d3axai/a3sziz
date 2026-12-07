import { createAuthClient } from "@neondatabase/auth";

type PlatformConfig = {
  neonAuthUrl?: string;
};

function getAuthUrl() {
  const config = (window as Window & { __MANUS_CONFIG__?: PlatformConfig }).__MANUS_CONFIG__;
  return config?.neonAuthUrl ?? "";
}

// The generated Better Auth client type is deeply recursive and can overflow
// TypeScript's serializer in this Vite application. Keep the runtime client
// opaque at this boundary; the public methods are still checked at call sites
// through the package's implementation and runtime API.
let client: any = null;

export function getNeonAuthClient() {
  const url = getAuthUrl();
  if (!url) return null;
  if (!client) client = createAuthClient(url);
  return client;
}
