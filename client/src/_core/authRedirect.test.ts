import { describe, expect, it } from "vitest";
import { TRPCClientError } from "@trpc/client";
import { shouldRedirectToLogin } from "./authRedirect";

function trpcError(code: "UNAUTHORIZED" | "FORBIDDEN") {
  return new TRPCClientError(code === "FORBIDDEN"
    ? "You do not have required permission (10002)"
    : "Please login (10001)", {
      result: { error: { data: { code } } },
    });
}

describe("admin login redirect guard", () => {
  it("never redirects from the admin page for a forbidden signed-in user", () => {
    expect(shouldRedirectToLogin(trpcError("FORBIDDEN"), "/admin")).toBe(false);
  });

  it("never redirects from the admin page for an unauthenticated response", () => {
    expect(shouldRedirectToLogin(trpcError("UNAUTHORIZED"), "/admin")).toBe(false);
  });

  it("keeps automatic login available for unauthenticated public routes", () => {
    expect(shouldRedirectToLogin(trpcError("UNAUTHORIZED"), "/")).toBe(true);
  });

  it("does not redirect on non-TRPC errors", () => {
    expect(shouldRedirectToLogin(new Error("network"), "/")).toBe(false);
  });
});
