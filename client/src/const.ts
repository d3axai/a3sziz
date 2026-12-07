import { getNeonAuthClient } from "@/_core/neonAuth";

export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Start Neon Auth OAuth. The Neon Auth service owns the provider callback and
// returns the browser to this trusted application origin.
export const startLogin = async () => {
  const auth = getNeonAuthClient();
  if (!auth) throw new Error("Neon Auth is not configured");
  const result = await auth.signIn.social({
    provider: "google",
    callbackURL: `${window.location.origin}/admin`,
  });
  if (result.error) throw new Error(result.error.message ?? "Neon Auth login failed");
};
