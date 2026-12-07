import {
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/** Core user table backing the existing Manus OAuth flow. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const activationCodes = mysqlTable(
  "activation_codes",
  {
    id: int("id").autoincrement().primaryKey(),
    codeHash: varchar("codeHash", { length: 64 }).notNull(),
    codeSuffix: varchar("codeSuffix", { length: 6 }).notNull(),
    plan: mysqlEnum("plan", ["day", "week", "month", "lifetime"]).notNull(),
    durationDays: int("durationDays"),
    status: mysqlEnum("status", ["active", "suspended"]).default("active").notNull(),
    maxDevices: int("maxDevices").default(1).notNull(),
    note: varchar("note", { length: 255 }),
    createdBy: int("createdBy").references(() => users.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    firstActivatedAt: timestamp("firstActivatedAt"),
    expiresAt: timestamp("expiresAt"),
  },
  (table) => ({
    codeHashUnique: uniqueIndex("activation_codes_code_hash_unique").on(table.codeHash),
    createdAtIndex: index("activation_codes_created_at_idx").on(table.createdAt),
    statusIndex: index("activation_codes_status_idx").on(table.status),
  }),
);

export const activationDevices = mysqlTable(
  "activation_devices",
  {
    id: int("id").autoincrement().primaryKey(),
    codeId: int("codeId").notNull().references(() => activationCodes.id, { onDelete: "cascade" }),
    deviceHash: varchar("deviceHash", { length: 64 }).notNull(),
    deviceLabel: varchar("deviceLabel", { length: 120 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    lastSeenAt: timestamp("lastSeenAt").defaultNow().notNull(),
  },
  (table) => ({
    codeDeviceUnique: uniqueIndex("activation_devices_code_device_unique").on(table.codeId, table.deviceHash),
    codeIdIndex: index("activation_devices_code_id_idx").on(table.codeId),
  }),
);

export const activationSessions = mysqlTable(
  "activation_sessions",
  {
    id: int("id").autoincrement().primaryKey(),
    tokenHash: varchar("tokenHash", { length: 64 }).notNull(),
    codeId: int("codeId").notNull().references(() => activationCodes.id, { onDelete: "cascade" }),
    deviceHash: varchar("deviceHash", { length: 64 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    lastSeenAt: timestamp("lastSeenAt").defaultNow().notNull(),
    expiresAt: timestamp("expiresAt").notNull(),
    revokedAt: timestamp("revokedAt"),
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
