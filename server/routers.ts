import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import {
  ACTIVATION_COOKIE,
  ACTIVATION_SESSION_MAX_AGE_MS,
  activateCode,
  createCodes,
  getOverview,
  listCodes,
  resetCodeDevices,
  setCodeSuspended,
  validateSession,
} from "./activation/service";

function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  const prefix = `${name}=`;
  const entry = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : undefined;
}

function activationCookieOptions() {
  return {
    httpOnly: true,
    secure: true,
    sameSite: "none" as const,
    path: "/",
    maxAge: ACTIVATION_SESSION_MAX_AGE_MS,
  };
}

function clearActivationCookie(res: { clearCookie: (name: string, options: Record<string, unknown>) => unknown }) {
  res.clearCookie(ACTIVATION_COOKIE, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
  });
}

function mapServiceError(error: unknown): never {
  if (error instanceof Error && error.message === "DATABASE_UNAVAILABLE") {
    throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "خدمة قاعدة البيانات غير متاحة حاليًا." });
  }
  console.error("Activation service error:", error);
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "تعذر إكمال العملية. حاول مرة أخرى." });
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) => ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  activation: router({
    activate: publicProcedure
      .input(z.object({
        code: z.string().trim().min(1).max(64),
        deviceId: z.string().min(16).max(128).regex(/^[A-Za-z0-9_-]+$/),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          const result = await activateCode(input);
          if (result.status === "valid") {
            ctx.res.cookie(ACTIVATION_COOKIE, result.token, activationCookieOptions());
            const { token: _token, ...publicResult } = result;
            return publicResult;
          }
          return result;
        } catch (error) {
          return mapServiceError(error);
        }
      }),
    session: publicProcedure
      .input(z.object({ deviceId: z.string().min(16).max(128).regex(/^[A-Za-z0-9_-]+$/) }))
      .query(async ({ ctx, input }) => {
        try {
          const token = readCookie(ctx.req.headers.cookie, ACTIVATION_COOKIE);
          const result = await validateSession(token, input.deviceId);
          if (result.status !== "valid") clearActivationCookie(ctx.res);
          return result;
        } catch (error) {
          return mapServiceError(error);
        }
      }),
  }),
  admin: router({
    overview: adminProcedure.query(async () => {
      try { return await getOverview(); } catch (error) { return mapServiceError(error); }
    }),
    codes: router({
      list: adminProcedure
        .input(z.object({
          search: z.string().max(64).optional(),
          status: z.enum(["all", "active", "ready", "expired", "suspended"]).optional(),
        }))
        .query(async ({ input }) => {
          try { return await listCodes(input); } catch (error) { return mapServiceError(error); }
        }),
      create: adminProcedure
        .input(z.object({
          count: z.number().int().min(1).max(100),
          plan: z.enum(["day", "week", "month", "lifetime"]),
          maxDevices: z.number().int().min(1).max(20),
          note: z.string().max(255).optional(),
        }))
        .mutation(async ({ ctx, input }) => {
          try {
            const codes = await createCodes({ ...input, createdBy: ctx.user.id });
            return { codes, createdCount: codes.length };
          } catch (error) { return mapServiceError(error); }
        }),
      setSuspended: adminProcedure
        .input(z.object({ id: z.number().int().positive(), suspended: z.boolean() }))
        .mutation(async ({ input }) => {
          try { await setCodeSuspended(input.id, input.suspended); return { success: true }; }
          catch (error) { return mapServiceError(error); }
        }),
      resetDevices: adminProcedure
        .input(z.object({ id: z.number().int().positive() }))
        .mutation(async ({ input }) => {
          try { await resetCodeDevices(input.id); return { success: true }; }
          catch (error) { return mapServiceError(error); }
        }),
    }),
  }),
});

export type AppRouter = typeof appRouter;
