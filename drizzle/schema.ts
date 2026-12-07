import {
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["user", "admin"]);
export const planEnum = pgEnum("plan", ["day", "week", "month", "lifetime"]);
export const activationStatusEnum = pgEnum("activation_status", ["active", "suspended"]);

/** Core user table backing the existing OAuth flow. */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: roleEnum("role").default("user").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn", { withTimezone: true }).defaultNow().notNull(),
});

export const activationCodes = pgTable(
  "activation_codes",
  {
    id: serial("id").primaryKey(),
    codeHash: varchar("codeHash", { length: 64 }).notNull(),
    codeSuffix: varchar("codeSuffix", { length: 6 }).notNull(),
    plan: planEnum("plan").notNull(),
    durationDays: integer("durationDays"),
    status: activationStatusEnum("status").default("active").notNull(),
    maxDevices: integer("maxDevices").default(1).notNull(),
    note: varchar("note", { length: 255 }),
    createdBy: integer("createdBy").references(() => users.id),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
    firstActivatedAt: timestamp("firstActivatedAt", { withTimezone: true }),
    expiresAt: timestamp("expiresAt", { withTimezone: true }),
  },
  (table) => ({
    codeHashUnique: uniqueIndex("activation_codes_code_hash_unique").on(table.codeHash),
    createdAtIndex: index("activation_codes_created_at_idx").on(table.createdAt),
    statusIndex: index("activation_codes_status_idx").on(table.status),
  }),
);

export const activationDevices = pgTable(
  "activation_devices",
  {
    id: serial("id").primaryKey(),
    codeId: integer("codeId").notNull().references(() => activationCodes.id, { onDelete: "cascade" }),
    deviceHash: varchar("deviceHash", { length: 64 }).notNull(),
    deviceLabel: varchar("deviceLabel", { length: 120 }),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
    lastSeenAt: timestamp("lastSeenAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    codeDeviceUnique: uniqueIndex("activation_devices_code_device_unique").on(table.codeId, table.deviceHash),
    codeIdIndex: index("activation_devices_code_id_idx").on(table.codeId),
  }),
);

export const activationSessions = pgTable(
  "activation_sessions",
  {
    id: serial("id").primaryKey(),
    tokenHash: varchar("tokenHash", { length: 64 }).notNull(),
    codeId: integer("codeId").notNull().references(() => activationCodes.id, { onDelete: "cascade" }),
    deviceHash: varchar("deviceHash", { length: 64 }).notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
    lastSeenAt: timestamp("lastSeenAt", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expiresAt", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revokedAt", { withTimezone: true }),
  },
  (table) => ({
    tokenHashUnique: uniqueIndex("activation_sessions_token_hash_unique").on(table.tokenHash),
    codeDeviceIndex: index("activation_sessions_code_device_idx").on(table.codeId, table.deviceHash),
    expiryIndex: index("activation_sessions_expiry_idx").on(table.expiresAt),
  }),
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type ActivationCode = typeof activationCodes.$inferSelect;
