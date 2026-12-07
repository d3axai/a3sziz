import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { ADMIN_EMAIL } from "./_core/adminAccess";

function contextFor(email: string | null): TrpcContext {
  return {
    user: email
      ? {
          id: 1,
          openId: "verified-user",
          email,
          name: "Verified User",
          loginMethod: "neon",
          role: "admin",
          createdAt: new Date(),
          updatedAt: new Date(),
          lastSignedIn: new Date(),
        }
      : null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("server-side admin access", () => {
  it("uses only the requested administrator email", () => {
    expect(ADMIN_EMAIL).toBe("7drabd1@gmail.com");
  });

  it("rejects a different email even when its database role says admin", async () => {
    const caller = appRouter.createCaller(contextFor("other@example.com"));
    await expect(caller.admin.overview()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects unauthenticated direct API access", async () => {
    const caller = appRouter.createCaller(contextFor(null));
    await expect(caller.admin.codes.list({ status: "all" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
