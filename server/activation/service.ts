import { createHash, randomBytes } from "node:crypto";
import { and, count, desc, eq, like, or, sql } from "drizzle-orm";
import { activationCodes, activationDevices, activationSessions } from "../../drizzle/schema";
import { getDb } from "../db";

export const planDurations = {
  day: 1,
  week: 7,
  month: 30,
  lifetime: null,
} as const;

export type SubscriptionPlan = keyof typeof planDurations;
export type StoredCodeStatus = "active" | "suspended";
export type ActivationStatus = "valid" | "expired" | "blocked" | "invalid" | "device_limit" | "inactive" | "session_expired" | "device_mismatch";

export const ACTIVATION_COOKIE = "activation_session";
export const ACTIVATION_SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export function normalizeCode(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function hashValue(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function generateActivationCode(): string {
  const entropy = randomBytes(12).toString("hex").toUpperCase();
  return `6AZ-${entropy.match(/.{1,6}/g)?.join("-") ?? entropy}`;
}

export function addPlanDuration(plan: SubscriptionPlan, from: Date): Date | null {
  const days = planDurations[plan];
  if (days === null) return null;
  const expiry = new Date(from);
  expiry.setUTCDate(expiry.getUTCDate() + days);
  return expiry;
}

export function deriveStatus(
  status: StoredCodeStatus,
  expiresAt: Date | null,
  firstActivatedAt: Date | null = null,
  now = new Date(),
): "ready" | "active" | "expired" | "suspended" {
  if (status === "suspended") return "suspended";
  if (expiresAt && expiresAt.getTime() <= now.getTime()) return "expired";
  return firstActivatedAt ? "active" : "ready";
}

function toTimestamp(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

export async function createCodes(input: {
  count: number;
  plan: SubscriptionPlan;
  maxDevices: number;
  note?: string;
  createdBy: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");

  const createdAt = new Date();
  const items = Array.from({ length: input.count }, () => {
    const code = generateActivationCode();
    const normalized = normalizeCode(code);
    return {
      code,
      values: {
        codeHash: hashValue(normalized),
        codeSuffix: normalized.slice(-6),
        plan: input.plan,
        durationDays: planDurations[input.plan],
        status: "active" as const,
        maxDevices: input.maxDevices,
        note: input.note?.trim() || null,
        createdBy: input.createdBy,
        createdAt,
      },
    };
  });

  await db.insert(activationCodes).values(items.map((item) => item.values));
  // The clear codes are returned once and are never stored server-side.
  return items.map(({ code }) => code);
}

export async function activateCode(input: { code: string; deviceId: string }) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");

  const normalized = normalizeCode(input.code);
  if (normalized.length < 12 || normalized.length > 32) return { status: "invalid" as const };
  const codeHash = hashValue(normalized);
  const deviceHash = hashValue(input.deviceId);
  const now = new Date();
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashValue(token);

  const result = await db.transaction(async (tx) => {
    const [record] = await tx
      .select()
      .from(activationCodes)
      .where(eq(activationCodes.codeHash, codeHash))
      .limit(1)
      .for("update");

    if (!record) return { status: "invalid" as const };
    if (record.status === "suspended") return { status: "blocked" as const };
    if (record.expiresAt && record.expiresAt.getTime() <= now.getTime()) {
      return { status: "expired" as const };
    }

    const [existingDevice] = await tx
      .select({ id: activationDevices.id })
      .from(activationDevices)
      .where(and(eq(activationDevices.codeId, record.id), eq(activationDevices.deviceHash, deviceHash)))
      .limit(1);

    if (!existingDevice) {
      const [deviceCount] = await tx
        .select({ value: count() })
        .from(activationDevices)
        .where(eq(activationDevices.codeId, record.id));
      if ((deviceCount?.value ?? 0) >= record.maxDevices) return { status: "device_limit" as const };
      await tx.insert(activationDevices).values({
        codeId: record.id,
        deviceHash,
        createdAt: now,
        lastSeenAt: now,
      });
    } else {
      await tx.update(activationDevices).set({ lastSeenAt: now }).where(eq(activationDevices.id, existingDevice.id));
    }

    let expiresAt = record.expiresAt;
    if (!record.firstActivatedAt) {
      expiresAt = addPlanDuration(record.plan, now);
      await tx.update(activationCodes).set({ firstActivatedAt: now, expiresAt }).where(eq(activationCodes.id, record.id));
    }

    await tx.update(activationSessions)
      .set({ revokedAt: now })
      .where(and(
        eq(activationSessions.codeId, record.id),
        eq(activationSessions.deviceHash, deviceHash),
        sql`${activationSessions.revokedAt} is null`,
      ));
    await tx.insert(activationSessions).values({
      tokenHash,
      codeId: record.id,
      deviceHash,
      createdAt: now,
      lastSeenAt: now,
      expiresAt: new Date(now.getTime() + ACTIVATION_SESSION_MAX_AGE_MS),
    });

    return { status: "valid" as const, expiresAt: toTimestamp(expiresAt), plan: record.plan };
  });

  return result.status === "valid" ? { ...result, token } : result;
}

export async function validateSession(token: string | undefined, deviceId: string) {
  if (!token) return { status: "inactive" as const };
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");

  const tokenHash = hashValue(token);
  const deviceHash = hashValue(deviceId);
  const now = new Date();
  const [session] = await db.select().from(activationSessions)
    .where(eq(activationSessions.tokenHash, tokenHash)).limit(1);

  if (!session || session.revokedAt) return { status: "inactive" as const };
  if (session.expiresAt.getTime() <= now.getTime()) return { status: "session_expired" as const };
  if (session.deviceHash !== deviceHash) return { status: "device_mismatch" as const };

  const [code] = await db.select().from(activationCodes)
    .where(eq(activationCodes.id, session.codeId)).limit(1);
  if (!code) return { status: "inactive" as const };
  if (code.status === "suspended") return { status: "blocked" as const };
  if (code.expiresAt && code.expiresAt.getTime() <= now.getTime()) return { status: "expired" as const };

  await db.update(activationSessions).set({ lastSeenAt: now }).where(eq(activationSessions.id, session.id));
  await db.update(activationDevices).set({ lastSeenAt: now }).where(and(
    eq(activationDevices.codeId, session.codeId),
    eq(activationDevices.deviceHash, deviceHash),
  ));

  return {
    status: "valid" as const,
    plan: code.plan,
    expiresAt: toTimestamp(code.expiresAt),
    firstActivatedAt: toTimestamp(code.firstActivatedAt),
  };
}

export async function getOverview() {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const rows = await db.select({ status: activationCodes.status, expiresAt: activationCodes.expiresAt }).from(activationCodes);
  const now = new Date();
  const blocked = rows.filter((row) => row.status === "suspended").length;
  const expired = rows.filter((row) => row.status === "active" && row.expiresAt && row.expiresAt.getTime() <= now.getTime()).length;
  return { total: rows.length, active: rows.length - blocked - expired, expired, blocked };
}

export async function listCodes(input: { search?: string; status?: string }) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");

  const search = input.search?.trim() ?? "";
  const normalized = normalizeCode(search);
  const conditions = [];
  if (search) {
    const candidates = [like(activationCodes.codeSuffix, `%${normalized.slice(-6)}%`)];
    if (normalized.length >= 12) candidates.push(eq(activationCodes.codeHash, hashValue(normalized)));
    conditions.push(or(...candidates)!);
  }
  if (input.status === "suspended") conditions.push(eq(activationCodes.status, "suspended"));
  const rows = await db.select().from(activationCodes)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(activationCodes.createdAt))
    .limit(250);
  const deviceRows = rows.length
    ? await db.select({ codeId: activationDevices.codeId, total: count() })
      .from(activationDevices)
      .groupBy(activationDevices.codeId)
    : [];
  const deviceCounts = new Map(deviceRows.map((row) => [row.codeId, row.total]));
  const now = new Date();

  return rows.map((row) => {
    const derived = deriveStatus(row.status, row.expiresAt, row.firstActivatedAt, now);
    return {
      id: row.id,
      suffix: row.codeSuffix,
      status: derived,
      plan: row.plan,
      durationDays: row.durationDays,
      maxDevices: row.maxDevices,
      deviceCount: deviceCounts.get(row.id) ?? 0,
      note: row.note,
      createdAt: toTimestamp(row.createdAt),
      firstActivatedAt: toTimestamp(row.firstActivatedAt),
      expiresAt: toTimestamp(row.expiresAt),
    };
  }).filter((row) => !input.status || input.status === "all" || row.status === input.status || (input.status === "active" && row.status === "ready"));
}

export async function setCodeSuspended(id: number, suspended: boolean) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.update(activationCodes)
      .set({ status: suspended ? "suspended" : "active" })
      .where(eq(activationCodes.id, id));
    if (suspended) {
      await tx.update(activationSessions)
        .set({ revokedAt: now })
        .where(and(eq(activationSessions.codeId, id), sql`${activationSessions.revokedAt} is null`));
    }
  });
}

export async function resetCodeDevices(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.select({ id: activationCodes.id })
      .from(activationCodes)
      .where(eq(activationCodes.id, id))
      .limit(1)
      .for("update");
    await tx.delete(activationDevices).where(eq(activationDevices.codeId, id));
    await tx.update(activationSessions)
      .set({ revokedAt: now })
      .where(and(eq(activationSessions.codeId, id), sql`${activationSessions.revokedAt} is null`));
  });
}
