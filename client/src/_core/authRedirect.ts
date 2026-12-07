import { TRPCClientError } from "@trpc/client";

/**
 * Only an actual unauthenticated response may trigger an automatic login.
 * A forbidden response means that the user is signed in, but is not the
 * administrator; sending that user through OAuth again creates a login loop.
 */
export function shouldRedirectToLogin(error: unknown, pathname: string): boolean {
  if (!(error instanceof TRPCClientError)) return false;
  if (pathname === "/admin") return false;
  return error.data?.code === "UNAUTHORIZED";
}
