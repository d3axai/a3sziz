"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc2) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc2 = __getOwnPropDesc(from, key)) || desc2.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// api-entry.ts
var api_entry_exports = {};
__export(api_entry_exports, {
  default: () => handler
});
module.exports = __toCommonJS(api_entry_exports);

// server/_core/app.ts
var import_config = require("dotenv/config");
var import_express = __toESM(require("express"), 1);
var import_express2 = require("@trpc/server/adapters/express");

// shared/const.ts
var COOKIE_NAME = "webdev_app_session";
var ONE_YEAR_MS = 1e3 * 60 * 60 * 24 * 365;
var AXIOS_TIMEOUT_MS = 3e4;
var UNAUTHED_ERR_MSG = "Please login (10001)";
var NOT_ADMIN_ERR_MSG = "You do not have required permission (10002)";
var OAUTH_STATE_COOKIE = "__Host-oauth_state";
var decodeOAuthState = (state) => {
  let decoded;
  try {
    decoded = atob(state);
  } catch {
    return { redirectUri: "" };
  }
  try {
    const parsed = JSON.parse(decoded);
    if (parsed && typeof parsed.redirectUri === "string") return parsed;
  } catch {
  }
  return { redirectUri: decoded };
};

// server/_core/oauth.ts
var import_cookie2 = require("cookie");

// server/db.ts
var import_drizzle_orm = require("drizzle-orm");
var import_neon_http = require("drizzle-orm/neon-http");
var import_serverless = require("@neondatabase/serverless");

// drizzle/schema.ts
var import_pg_core = require("drizzle-orm/pg-core");
var roleEnum = (0, import_pg_core.pgEnum)("role", ["user", "admin"]);
var planEnum = (0, import_pg_core.pgEnum)("plan", ["day", "week", "month", "lifetime"]);
var activationStatusEnum = (0, import_pg_core.pgEnum)("activation_status", ["active", "suspended"]);
var users = (0, import_pg_core.pgTable)("users", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  openId: (0, import_pg_core.varchar)("openId", { length: 64 }).notNull().unique(),
  name: (0, import_pg_core.text)("name"),
  email: (0, import_pg_core.varchar)("email", { length: 320 }),
  loginMethod: (0, import_pg_core.varchar)("loginMethod", { length: 64 }),
  role: roleEnum("role").default("user").notNull(),
  createdAt: (0, import_pg_core.timestamp)("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: (0, import_pg_core.timestamp)("updatedAt", { withTimezone: true }).defaultNow().notNull(),
  lastSignedIn: (0, import_pg_core.timestamp)("lastSignedIn", { withTimezone: true }).defaultNow().notNull()
});
var activationCodes = (0, import_pg_core.pgTable)(
  "activation_codes",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    codeHash: (0, import_pg_core.varchar)("codeHash", { length: 64 }).notNull(),
    codeSuffix: (0, import_pg_core.varchar)("codeSuffix", { length: 6 }).notNull(),
    plan: planEnum("plan").notNull(),
    durationDays: (0, import_pg_core.integer)("durationDays"),
    status: activationStatusEnum("status").default("active").notNull(),
    maxDevices: (0, import_pg_core.integer)("maxDevices").default(1).notNull(),
    note: (0, import_pg_core.varchar)("note", { length: 255 }),
    createdBy: (0, import_pg_core.integer)("createdBy").references(() => users.id),
    createdAt: (0, import_pg_core.timestamp)("createdAt", { withTimezone: true }).defaultNow().notNull(),
    firstActivatedAt: (0, import_pg_core.timestamp)("firstActivatedAt", { withTimezone: true }),
    expiresAt: (0, import_pg_core.timestamp)("expiresAt", { withTimezone: true })
  },
  (table) => ({
    codeHashUnique: (0, import_pg_core.uniqueIndex)("activation_codes_code_hash_unique").on(table.codeHash),
    createdAtIndex: (0, import_pg_core.index)("activation_codes_created_at_idx").on(table.createdAt),
    statusIndex: (0, import_pg_core.index)("activation_codes_status_idx").on(table.status)
  })
);
var activationDevices = (0, import_pg_core.pgTable)(
  "activation_devices",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    codeId: (0, import_pg_core.integer)("codeId").notNull().references(() => activationCodes.id, { onDelete: "cascade" }),
    deviceHash: (0, import_pg_core.varchar)("deviceHash", { length: 64 }).notNull(),
    deviceLabel: (0, import_pg_core.varchar)("deviceLabel", { length: 120 }),
    createdAt: (0, import_pg_core.timestamp)("createdAt", { withTimezone: true }).defaultNow().notNull(),
    lastSeenAt: (0, import_pg_core.timestamp)("lastSeenAt", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => ({
    codeDeviceUnique: (0, import_pg_core.uniqueIndex)("activation_devices_code_device_unique").on(table.codeId, table.deviceHash),
    codeIdIndex: (0, import_pg_core.index)("activation_devices_code_id_idx").on(table.codeId)
  })
);
var activationSessions = (0, import_pg_core.pgTable)(
  "activation_sessions",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    tokenHash: (0, import_pg_core.varchar)("tokenHash", { length: 64 }).notNull(),
    codeId: (0, import_pg_core.integer)("codeId").notNull().references(() => activationCodes.id, { onDelete: "cascade" }),
    deviceHash: (0, import_pg_core.varchar)("deviceHash", { length: 64 }).notNull(),
    createdAt: (0, import_pg_core.timestamp)("createdAt", { withTimezone: true }).defaultNow().notNull(),
    lastSeenAt: (0, import_pg_core.timestamp)("lastSeenAt", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: (0, import_pg_core.timestamp)("expiresAt", { withTimezone: true }).notNull(),
    revokedAt: (0, import_pg_core.timestamp)("revokedAt", { withTimezone: true })
  },
  (table) => ({
    tokenHashUnique: (0, import_pg_core.uniqueIndex)("activation_sessions_token_hash_unique").on(table.tokenHash),
    codeDeviceIndex: (0, import_pg_core.index)("activation_sessions_code_device_idx").on(table.codeId, table.deviceHash),
    expiryIndex: (0, import_pg_core.index)("activation_sessions_expiry_idx").on(table.expiresAt)
  })
);

// server/_core/env.ts
var firstSet = (...values) => values.find((value) => Boolean(value)) ?? "";
var ENV = {
  get appId() {
    return firstSet(process.env.MANUS_PROJECT_ID, process.env.AZIZ_PROJECT_NEON_PROJECT_ID);
  },
  get cookieSecret() {
    return process.env.MANUS_JWT_SECRET ?? "";
  },
  get databaseUrl() {
    return firstSet(
      process.env.DATABASE_URL,
      process.env.AZIZ_PROJECT_DATABASE_URL,
      process.env.AZIZ_PROJECT_POSTGRES_URL,
      process.env.AZIZ_PROJECT_DATABASE_URL_UNPOOLED
    );
  },
  get oAuthServerUrl() {
    return process.env.MANUS_OAUTH_API_URL ?? "";
  },
  get ownerOpenId() {
    return firstSet(process.env.OWNER_OPEN_ID, process.env.AZIZ_PROJECT_OWNER_OPEN_ID);
  },
  get ownerEmail() {
    return firstSet(process.env.OWNER_EMAIL, process.env.AZIZ_PROJECT_OWNER_EMAIL).toLowerCase();
  },
  get neonAuthBaseUrl() {
    return firstSet(process.env.AZIZ_PROJECT_NEON_AUTH_BASE_URL, process.env.AZIZ_PROJECT_VITE_NEON_AUTH_URL);
  },
  get neonAuthJwksUrl() {
    return process.env.AZIZ_PROJECT_NEON_AUTH_JWKS_URL ?? "";
  },
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
  get forgeApiUrl() {
    return process.env.MANUS_API_URL ?? "";
  },
  get forgeApiKey() {
    return process.env.MANUS_API_KEY ?? "";
  }
};

// server/db.ts
function createDb(uri) {
  const sql2 = (0, import_serverless.neon)(uri);
  return (0, import_neon_http.drizzle)({ client: sql2 });
}
var _db = null;
async function getDb() {
  if (!_db && ENV.databaseUrl) {
    try {
      _db = createDb(ENV.databaseUrl);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}
async function upsertUser(user) {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }
  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }
  try {
    const values = { openId: user.openId };
    const updateSet = {};
    const textFields = ["name", "email", "loginMethod"];
    const assignNullable = (field) => {
      const value = user[field];
      if (value === void 0) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== void 0) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== void 0) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId || ENV.ownerEmail && user.email?.toLowerCase() === ENV.ownerEmail) {
      values.role = "admin";
      updateSet.role = "admin";
    }
    if (!values.lastSignedIn) {
      values.lastSignedIn = /* @__PURE__ */ new Date();
    }
    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = /* @__PURE__ */ new Date();
    }
    await db.insert(users).values(values).onConflictDoUpdate({
      target: users.openId,
      set: updateSet
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}
async function getUserByOpenId(openId) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return void 0;
  }
  const result = await db.select().from(users).where((0, import_drizzle_orm.eq)(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : void 0;
}

// server/_core/cookies.ts
function getSessionCookieOptions(_req) {
  return { httpOnly: true, path: "/", sameSite: "none", secure: true };
}

// shared/_core/errors.ts
var HttpError = class extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "HttpError";
  }
};
var ForbiddenError = (msg) => new HttpError(403, msg);

// server/_core/sdk.ts
var import_axios = __toESM(require("axios"), 1);
var import_cookie = require("cookie");
var import_jose = require("jose");
var isNonEmptyString = (value) => typeof value === "string" && value.length > 0;
var EXCHANGE_TOKEN_PATH = `/webdev.v1.WebDevAuthPublicService/ExchangeToken`;
var GET_USER_INFO_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfo`;
var GET_USER_INFO_WITH_JWT_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfoWithJwt`;
var OAuthService = class {
  constructor(client) {
    this.client = client;
    console.log("[OAuth] Initialized with baseURL:", ENV.oAuthServerUrl);
    if (!ENV.oAuthServerUrl) {
      console.error(
        "[OAuth] ERROR: MANUS_OAUTH_API_URL is not configured! Set MANUS_OAUTH_API_URL environment variable."
      );
    }
  }
  decodeState(state) {
    return decodeOAuthState(state).redirectUri;
  }
  async getTokenByCode(code, state) {
    const payload = {
      clientId: ENV.appId,
      grantType: "authorization_code",
      code,
      redirectUri: this.decodeState(state)
    };
    const { data } = await this.client.post(
      EXCHANGE_TOKEN_PATH,
      payload
    );
    return data;
  }
  async getUserInfoByToken(token) {
    const { data } = await this.client.post(
      GET_USER_INFO_PATH,
      {
        accessToken: token.accessToken
      }
    );
    return data;
  }
};
var createOAuthHttpClient = () => import_axios.default.create({
  baseURL: ENV.oAuthServerUrl,
  timeout: AXIOS_TIMEOUT_MS
});
var SDKServer = class {
  client;
  oauthService;
  constructor(client = createOAuthHttpClient()) {
    this.client = client;
    this.oauthService = new OAuthService(this.client);
  }
  deriveLoginMethod(platforms, fallback) {
    if (fallback && fallback.length > 0) return fallback;
    if (!Array.isArray(platforms) || platforms.length === 0) return null;
    const set = new Set(
      platforms.filter((p) => typeof p === "string")
    );
    if (set.has("REGISTERED_PLATFORM_EMAIL")) return "email";
    if (set.has("REGISTERED_PLATFORM_GOOGLE")) return "google";
    if (set.has("REGISTERED_PLATFORM_APPLE")) return "apple";
    if (set.has("REGISTERED_PLATFORM_MICROSOFT") || set.has("REGISTERED_PLATFORM_AZURE"))
      return "microsoft";
    if (set.has("REGISTERED_PLATFORM_GITHUB")) return "github";
    const first = Array.from(set)[0];
    return first ? first.toLowerCase() : null;
  }
  /**
   * Exchange OAuth authorization code for access token
   * @example
   * const tokenResponse = await sdk.exchangeCodeForToken(code, state);
   */
  async exchangeCodeForToken(code, state) {
    return this.oauthService.getTokenByCode(code, state);
  }
  /**
   * Get user information using access token
   * @example
   * const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
   */
  async getUserInfo(accessToken) {
    const data = await this.oauthService.getUserInfoByToken({
      accessToken
    });
    const loginMethod = this.deriveLoginMethod(
      data?.platforms,
      data?.platform ?? data.platform ?? null
    );
    return {
      ...data,
      platform: loginMethod,
      loginMethod
    };
  }
  parseCookies(cookieHeader) {
    if (!cookieHeader) {
      return /* @__PURE__ */ new Map();
    }
    const parsed = (0, import_cookie.parse)(cookieHeader);
    return new Map(Object.entries(parsed));
  }
  getSessionSecret() {
    const secret = ENV.cookieSecret;
    if (!secret) throw new Error("MANUS_JWT_SECRET is unavailable");
    return new TextEncoder().encode(secret);
  }
  async verifyNeonAuthToken(token) {
    if (!ENV.neonAuthJwksUrl) return null;
    try {
      const jwks = (0, import_jose.createRemoteJWKSet)(new URL(ENV.neonAuthJwksUrl));
      const { payload } = await (0, import_jose.jwtVerify)(token, jwks);
      if (!isNonEmptyString(payload.sub)) return null;
      return {
        openId: payload.sub,
        email: typeof payload.email === "string" ? payload.email : null,
        name: typeof payload.name === "string" ? payload.name : ""
      };
    } catch (error) {
      console.warn("[Auth] Neon Auth JWT verification failed", String(error));
      return null;
    }
  }
  /**
   * Create a session token for a Manus user openId
   * @example
   * const sessionToken = await sdk.createSessionToken(userInfo.openId);
   */
  async createSessionToken(openId, options = {}) {
    return this.signSession(
      {
        openId,
        appId: ENV.appId,
        name: options.name || ""
      },
      options
    );
  }
  async signSession(payload, options = {}) {
    const issuedAt = Date.now();
    const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
    const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1e3);
    const secretKey = this.getSessionSecret();
    return new import_jose.SignJWT({
      openId: payload.openId,
      appId: payload.appId,
      name: payload.name
    }).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setIssuedAt(Math.floor(issuedAt / 1e3)).setExpirationTime(expirationSeconds).sign(secretKey);
  }
  async verifySession(cookieValue) {
    if (!cookieValue) {
      console.warn("[Auth] Missing session cookie");
      return null;
    }
    try {
      const secretKey = this.getSessionSecret();
      const { payload } = await (0, import_jose.jwtVerify)(cookieValue, secretKey, {
        algorithms: ["HS256"]
      });
      const { openId, appId, name } = payload;
      if (!isNonEmptyString(openId) || (!isNonEmptyString(appId) || appId !== ENV.appId) || typeof name !== "string") {
        console.warn("[Auth] Session payload missing required fields");
        return null;
      }
      return {
        openId,
        appId,
        name
      };
    } catch (error) {
      console.warn("[Auth] Session verification failed", String(error));
      return null;
    }
  }
  async getUserInfoWithJwt(jwtToken) {
    const payload = {
      jwtToken,
      projectId: ENV.appId
    };
    const { data } = await this.client.post(
      GET_USER_INFO_WITH_JWT_PATH,
      payload
    );
    const loginMethod = this.deriveLoginMethod(
      data?.platforms,
      data?.platform ?? data.platform ?? null
    );
    return {
      ...data,
      platform: loginMethod,
      loginMethod
    };
  }
  async authenticateRequest(req) {
    const cookies = this.parseCookies(req.headers.cookie);
    let sessionToken = cookies.get(COOKIE_NAME);
    if (!sessionToken && req.path.startsWith("/api/scheduled/")) {
      const ticket = cookies.get("app_session_id");
      const identity = await this.verifySession(ticket);
      if (identity?.openId.startsWith(CRON_OPEN_ID_PREFIX)) sessionToken = ticket;
    }
    if (!sessionToken) {
      const authHeader = req.headers.authorization;
      if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
        sessionToken = authHeader.slice(7);
      }
    }
    if (req.headers.authorization?.startsWith("Bearer ")) {
      const neonIdentity = await this.verifyNeonAuthToken(req.headers.authorization.slice(7));
      if (neonIdentity) {
        const signedInAt2 = /* @__PURE__ */ new Date();
        await upsertUser({
          openId: neonIdentity.openId,
          name: neonIdentity.name || null,
          email: neonIdentity.email,
          lastSignedIn: signedInAt2
        });
        const user2 = await getUserByOpenId(neonIdentity.openId);
        if (!user2) throw ForbiddenError("User not found");
        return user2;
      }
    }
    const session = await this.verifySession(sessionToken);
    if (!session) {
      throw ForbiddenError("Invalid session cookie");
    }
    if (session.openId.startsWith(CRON_OPEN_ID_PREFIX)) {
      const userInfo = await this.getUserInfoWithJwt(sessionToken ?? "");
      const taskUid = userInfo.taskUid ?? null;
      if (!taskUid) {
        throw ForbiddenError("Cron session missing task_uid");
      }
      return buildCronUser(userInfo);
    }
    const sessionUserId = session.openId;
    const signedInAt = /* @__PURE__ */ new Date();
    let user = await getUserByOpenId(sessionUserId);
    if (!user) {
      try {
        const userInfo = await this.getUserInfoWithJwt(sessionToken ?? "");
        await upsertUser({
          openId: userInfo.openId,
          name: userInfo.name || null,
          email: userInfo.email ?? null,
          loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
          lastSignedIn: signedInAt
        });
        user = await getUserByOpenId(userInfo.openId);
      } catch (error) {
        console.error("[Auth] Failed to sync user from OAuth:", error);
        throw ForbiddenError("Failed to sync user info");
      }
    }
    if (!user) {
      throw ForbiddenError("User not found");
    }
    await upsertUser({
      openId: user.openId,
      lastSignedIn: signedInAt
    });
    return user;
  }
};
var CRON_OPEN_ID_PREFIX = "cron_";
function buildCronUser(userInfo) {
  const now = /* @__PURE__ */ new Date();
  return {
    id: -1,
    openId: userInfo.openId,
    name: userInfo.name || "Manus Scheduled Task",
    email: null,
    loginMethod: null,
    role: "user",
    createdAt: now,
    updatedAt: now,
    lastSignedIn: now,
    taskUid: userInfo.taskUid ?? void 0,
    isCron: true
  };
}
var sdk = new SDKServer();

// server/_core/oauth.ts
function getQueryParam(req, key) {
  const value = req.query[key];
  return typeof value === "string" ? value : void 0;
}
function registerOAuthRoutes(app2) {
  app2.get("/api/oauth/callback", async (req, res) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");
    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }
    const { nonce } = decodeOAuthState(state);
    const expectedNonce = (0, import_cookie2.parse)(req.headers.cookie ?? "")[OAUTH_STATE_COOKIE];
    if (!nonce || nonce !== expectedNonce) {
      res.status(403).json({ error: "invalid oauth state" });
      return;
    }
    res.clearCookie(OAUTH_STATE_COOKIE, { path: "/", secure: true, sameSite: "none" });
    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }
      await upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: /* @__PURE__ */ new Date()
      });
      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: ONE_YEAR_MS
      });
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
      res.redirect(302, "/");
    } catch (error) {
      console.error("[OAuth] Callback failed", error instanceof Error ? error.message : "unknown error");
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}

// server/_core/publicConfig.ts
var firstSet2 = (...values) => values.find((value) => Boolean(value)) ?? "";
function publicPlatformConfig(env = process.env) {
  return {
    projectId: firstSet2(env.MANUS_PROJECT_ID, env.AZIZ_PROJECT_NEON_PROJECT_ID),
    oauthPortalUrl: env.MANUS_OAUTH_PORTAL_URL ?? "",
    apiUrl: env.MANUS_API_URL ?? "",
    apiBrowserKey: env.MANUS_API_BROWSER_KEY ?? "",
    neonAuthUrl: firstSet2(
      env.AZIZ_PROJECT_VITE_NEON_AUTH_URL,
      env.AZIZ_PROJECT_NEON_AUTH_BASE_URL
    )
  };
}
function publicPlatformScript(env = process.env) {
  const json = JSON.stringify(publicPlatformConfig(env)).replaceAll("<", "\\u003c");
  return `window.__MANUS_CONFIG__=${json};`;
}

// server/routers.ts
var import_server3 = require("@trpc/server");
var import_zod2 = require("zod");

// server/_core/systemRouter.ts
var import_zod = require("zod");

// server/_core/notification.ts
var import_server = require("@trpc/server");
var TITLE_MAX_LENGTH = 1200;
var CONTENT_MAX_LENGTH = 2e4;
var trimValue = (value) => value.trim();
var isNonEmptyString2 = (value) => typeof value === "string" && value.trim().length > 0;
var buildEndpointUrl = (baseUrl) => {
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return new URL(
    "webdevtoken.v1.WebDevService/SendNotification",
    normalizedBase
  ).toString();
};
var validatePayload = (input) => {
  if (!isNonEmptyString2(input.title)) {
    throw new import_server.TRPCError({
      code: "BAD_REQUEST",
      message: "Notification title is required."
    });
  }
  if (!isNonEmptyString2(input.content)) {
    throw new import_server.TRPCError({
      code: "BAD_REQUEST",
      message: "Notification content is required."
    });
  }
  const title = trimValue(input.title);
  const content = trimValue(input.content);
  if (title.length > TITLE_MAX_LENGTH) {
    throw new import_server.TRPCError({
      code: "BAD_REQUEST",
      message: `Notification title must be at most ${TITLE_MAX_LENGTH} characters.`
    });
  }
  if (content.length > CONTENT_MAX_LENGTH) {
    throw new import_server.TRPCError({
      code: "BAD_REQUEST",
      message: `Notification content must be at most ${CONTENT_MAX_LENGTH} characters.`
    });
  }
  return { title, content };
};
async function notifyOwner(payload) {
  const { title, content } = validatePayload(payload);
  if (!ENV.forgeApiUrl) {
    throw new import_server.TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Notification service URL is not configured."
    });
  }
  if (!ENV.forgeApiKey) {
    throw new import_server.TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Notification service API key is not configured."
    });
  }
  const endpoint = buildEndpointUrl(ENV.forgeApiUrl);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${ENV.forgeApiKey}`,
        "content-type": "application/json",
        "connect-protocol-version": "1"
      },
      body: JSON.stringify({ title, content })
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.warn(
        `[Notification] Failed to notify owner (${response.status} ${response.statusText})${detail ? `: ${detail}` : ""}`
      );
      return false;
    }
    return true;
  } catch (error) {
    console.warn("[Notification] Error calling notification service:", error);
    return false;
  }
}

// server/_core/trpc.ts
var import_server2 = require("@trpc/server");
var import_superjson = __toESM(require("superjson"), 1);
var t = import_server2.initTRPC.context().create({
  transformer: import_superjson.default
});
var router = t.router;
var publicProcedure = t.procedure;
var requireUser = t.middleware(async (opts) => {
  const { ctx, next } = opts;
  if (!ctx.user) {
    throw new import_server2.TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user
    }
  });
});
var protectedProcedure = t.procedure.use(requireUser);
var adminProcedure = t.procedure.use(
  t.middleware(async (opts) => {
    const { ctx, next } = opts;
    if (!ctx.user || ctx.user.role !== "admin") {
      throw new import_server2.TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }
    return next({
      ctx: {
        ...ctx,
        user: ctx.user
      }
    });
  })
);

// server/_core/systemRouter.ts
var systemRouter = router({
  health: publicProcedure.input(
    import_zod.z.object({
      timestamp: import_zod.z.number().min(0, "timestamp cannot be negative")
    })
  ).query(() => ({
    ok: true
  })),
  notifyOwner: adminProcedure.input(
    import_zod.z.object({
      title: import_zod.z.string().min(1, "title is required"),
      content: import_zod.z.string().min(1, "content is required")
    })
  ).mutation(async ({ input }) => {
    const delivered = await notifyOwner(input);
    return {
      success: delivered
    };
  })
});

// server/activation/service.ts
var import_node_crypto = require("node:crypto");
var import_drizzle_orm2 = require("drizzle-orm");
var planDurations = {
  day: 1,
  week: 7,
  month: 30,
  lifetime: null
};
var ACTIVATION_COOKIE = "activation_session";
var ACTIVATION_SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1e3;
function normalizeCode(value) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}
function hashValue(value) {
  return (0, import_node_crypto.createHash)("sha256").update(value).digest("hex");
}
function generateActivationCode() {
  const entropy = (0, import_node_crypto.randomBytes)(12).toString("hex").toUpperCase();
  return `6AZ-${entropy.match(/.{1,6}/g)?.join("-") ?? entropy}`;
}
function addPlanDuration(plan, from) {
  const days = planDurations[plan];
  if (days === null) return null;
  const expiry = new Date(from);
  expiry.setUTCDate(expiry.getUTCDate() + days);
  return expiry;
}
function deriveStatus(status, expiresAt, firstActivatedAt = null, now = /* @__PURE__ */ new Date()) {
  if (status === "suspended") return "suspended";
  if (expiresAt && expiresAt.getTime() <= now.getTime()) return "expired";
  return firstActivatedAt ? "active" : "ready";
}
function toTimestamp(value) {
  return value ? value.toISOString() : null;
}
async function createCodes(input) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const createdAt = /* @__PURE__ */ new Date();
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
        status: "active",
        maxDevices: input.maxDevices,
        note: input.note?.trim() || null,
        createdBy: input.createdBy,
        createdAt
      }
    };
  });
  await db.insert(activationCodes).values(items.map((item) => item.values));
  return items.map(({ code }) => code);
}
async function activateCode(input) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const normalized = normalizeCode(input.code);
  if (normalized.length < 12 || normalized.length > 32) return { status: "invalid" };
  const codeHash = hashValue(normalized);
  const deviceHash = hashValue(input.deviceId);
  const now = /* @__PURE__ */ new Date();
  const token = (0, import_node_crypto.randomBytes)(32).toString("base64url");
  const tokenHash = hashValue(token);
  const result = await db.transaction(async (tx) => {
    const [record] = await tx.select().from(activationCodes).where((0, import_drizzle_orm2.eq)(activationCodes.codeHash, codeHash)).limit(1).for("update");
    if (!record) return { status: "invalid" };
    if (record.status === "suspended") return { status: "blocked" };
    if (record.expiresAt && record.expiresAt.getTime() <= now.getTime()) {
      return { status: "expired" };
    }
    const [existingDevice] = await tx.select({ id: activationDevices.id }).from(activationDevices).where((0, import_drizzle_orm2.and)((0, import_drizzle_orm2.eq)(activationDevices.codeId, record.id), (0, import_drizzle_orm2.eq)(activationDevices.deviceHash, deviceHash))).limit(1);
    if (!existingDevice) {
      const [deviceCount] = await tx.select({ value: (0, import_drizzle_orm2.count)() }).from(activationDevices).where((0, import_drizzle_orm2.eq)(activationDevices.codeId, record.id));
      if ((deviceCount?.value ?? 0) >= record.maxDevices) return { status: "device_limit" };
      await tx.insert(activationDevices).values({
        codeId: record.id,
        deviceHash,
        createdAt: now,
        lastSeenAt: now
      });
    } else {
      await tx.update(activationDevices).set({ lastSeenAt: now }).where((0, import_drizzle_orm2.eq)(activationDevices.id, existingDevice.id));
    }
    let expiresAt = record.expiresAt;
    if (!record.firstActivatedAt) {
      expiresAt = addPlanDuration(record.plan, now);
      await tx.update(activationCodes).set({ firstActivatedAt: now, expiresAt }).where((0, import_drizzle_orm2.eq)(activationCodes.id, record.id));
    }
    await tx.update(activationSessions).set({ revokedAt: now }).where((0, import_drizzle_orm2.and)(
      (0, import_drizzle_orm2.eq)(activationSessions.codeId, record.id),
      (0, import_drizzle_orm2.eq)(activationSessions.deviceHash, deviceHash),
      import_drizzle_orm2.sql`${activationSessions.revokedAt} is null`
    ));
    await tx.insert(activationSessions).values({
      tokenHash,
      codeId: record.id,
      deviceHash,
      createdAt: now,
      lastSeenAt: now,
      expiresAt: new Date(now.getTime() + ACTIVATION_SESSION_MAX_AGE_MS)
    });
    return { status: "valid", expiresAt: toTimestamp(expiresAt), plan: record.plan };
  });
  return result.status === "valid" ? { ...result, token } : result;
}
async function validateSession(token, deviceId) {
  if (!token) return { status: "inactive" };
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const tokenHash = hashValue(token);
  const deviceHash = hashValue(deviceId);
  const now = /* @__PURE__ */ new Date();
  const [session] = await db.select().from(activationSessions).where((0, import_drizzle_orm2.eq)(activationSessions.tokenHash, tokenHash)).limit(1);
  if (!session || session.revokedAt) return { status: "inactive" };
  if (session.expiresAt.getTime() <= now.getTime()) return { status: "session_expired" };
  if (session.deviceHash !== deviceHash) return { status: "device_mismatch" };
  const [code] = await db.select().from(activationCodes).where((0, import_drizzle_orm2.eq)(activationCodes.id, session.codeId)).limit(1);
  if (!code) return { status: "inactive" };
  if (code.status === "suspended") return { status: "blocked" };
  if (code.expiresAt && code.expiresAt.getTime() <= now.getTime()) return { status: "expired" };
  await db.update(activationSessions).set({ lastSeenAt: now }).where((0, import_drizzle_orm2.eq)(activationSessions.id, session.id));
  await db.update(activationDevices).set({ lastSeenAt: now }).where((0, import_drizzle_orm2.and)(
    (0, import_drizzle_orm2.eq)(activationDevices.codeId, session.codeId),
    (0, import_drizzle_orm2.eq)(activationDevices.deviceHash, deviceHash)
  ));
  return {
    status: "valid",
    plan: code.plan,
    expiresAt: toTimestamp(code.expiresAt),
    firstActivatedAt: toTimestamp(code.firstActivatedAt)
  };
}
async function getOverview() {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const rows = await db.select({ status: activationCodes.status, expiresAt: activationCodes.expiresAt }).from(activationCodes);
  const now = /* @__PURE__ */ new Date();
  const blocked = rows.filter((row) => row.status === "suspended").length;
  const expired = rows.filter((row) => row.status === "active" && row.expiresAt && row.expiresAt.getTime() <= now.getTime()).length;
  return { total: rows.length, active: rows.length - blocked - expired, expired, blocked };
}
async function listCodes(input) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const search = input.search?.trim() ?? "";
  const normalized = normalizeCode(search);
  const conditions = [];
  if (search) {
    const candidates = [(0, import_drizzle_orm2.like)(activationCodes.codeSuffix, `%${normalized.slice(-6)}%`)];
    if (normalized.length >= 12) candidates.push((0, import_drizzle_orm2.eq)(activationCodes.codeHash, hashValue(normalized)));
    conditions.push((0, import_drizzle_orm2.or)(...candidates));
  }
  if (input.status === "suspended") conditions.push((0, import_drizzle_orm2.eq)(activationCodes.status, "suspended"));
  const rows = await db.select().from(activationCodes).where(conditions.length ? (0, import_drizzle_orm2.and)(...conditions) : void 0).orderBy((0, import_drizzle_orm2.desc)(activationCodes.createdAt)).limit(250);
  const deviceRows = rows.length ? await db.select({ codeId: activationDevices.codeId, total: (0, import_drizzle_orm2.count)() }).from(activationDevices).groupBy(activationDevices.codeId) : [];
  const deviceCounts = new Map(deviceRows.map((row) => [row.codeId, row.total]));
  const now = /* @__PURE__ */ new Date();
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
      expiresAt: toTimestamp(row.expiresAt)
    };
  }).filter((row) => !input.status || input.status === "all" || row.status === input.status || input.status === "active" && row.status === "ready");
}
async function setCodeSuspended(id, suspended) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const now = /* @__PURE__ */ new Date();
  await db.transaction(async (tx) => {
    await tx.update(activationCodes).set({ status: suspended ? "suspended" : "active" }).where((0, import_drizzle_orm2.eq)(activationCodes.id, id));
    if (suspended) {
      await tx.update(activationSessions).set({ revokedAt: now }).where((0, import_drizzle_orm2.and)((0, import_drizzle_orm2.eq)(activationSessions.codeId, id), import_drizzle_orm2.sql`${activationSessions.revokedAt} is null`));
    }
  });
}
async function resetCodeDevices(id) {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_UNAVAILABLE");
  const now = /* @__PURE__ */ new Date();
  await db.transaction(async (tx) => {
    await tx.select({ id: activationCodes.id }).from(activationCodes).where((0, import_drizzle_orm2.eq)(activationCodes.id, id)).limit(1).for("update");
    await tx.delete(activationDevices).where((0, import_drizzle_orm2.eq)(activationDevices.codeId, id));
    await tx.update(activationSessions).set({ revokedAt: now }).where((0, import_drizzle_orm2.and)((0, import_drizzle_orm2.eq)(activationSessions.codeId, id), import_drizzle_orm2.sql`${activationSessions.revokedAt} is null`));
  });
}

// server/routers.ts
function readCookie(header, name) {
  if (!header) return void 0;
  const prefix = `${name}=`;
  const entry = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : void 0;
}
function activationCookieOptions() {
  return {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: ACTIVATION_SESSION_MAX_AGE_MS
  };
}
function clearActivationCookie(res) {
  res.clearCookie(ACTIVATION_COOKIE, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/"
  });
}
function mapServiceError(error) {
  if (error instanceof Error && error.message === "DATABASE_UNAVAILABLE") {
    throw new import_server3.TRPCError({ code: "SERVICE_UNAVAILABLE", message: "\u062E\u062F\u0645\u0629 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u062D\u0627\u0644\u064A\u064B\u0627." });
  }
  console.error("Activation service error:", error);
  throw new import_server3.TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "\u062A\u0639\u0630\u0631 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0639\u0645\u0644\u064A\u0629. \u062D\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649." });
}
var appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) => ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true };
    })
  }),
  activation: router({
    activate: publicProcedure.input(import_zod2.z.object({
      code: import_zod2.z.string().trim().min(1).max(64),
      deviceId: import_zod2.z.string().min(16).max(128).regex(/^[A-Za-z0-9_-]+$/)
    })).mutation(async ({ ctx, input }) => {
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
    session: publicProcedure.input(import_zod2.z.object({ deviceId: import_zod2.z.string().min(16).max(128).regex(/^[A-Za-z0-9_-]+$/) })).query(async ({ ctx, input }) => {
      try {
        const token = readCookie(ctx.req.headers.cookie, ACTIVATION_COOKIE);
        const result = await validateSession(token, input.deviceId);
        if (result.status !== "valid") clearActivationCookie(ctx.res);
        return result;
      } catch (error) {
        return mapServiceError(error);
      }
    })
  }),
  admin: router({
    overview: adminProcedure.query(async () => {
      try {
        return await getOverview();
      } catch (error) {
        return mapServiceError(error);
      }
    }),
    codes: router({
      list: adminProcedure.input(import_zod2.z.object({
        search: import_zod2.z.string().max(64).optional(),
        status: import_zod2.z.enum(["all", "active", "ready", "expired", "suspended"]).optional()
      })).query(async ({ input }) => {
        try {
          return await listCodes(input);
        } catch (error) {
          return mapServiceError(error);
        }
      }),
      create: adminProcedure.input(import_zod2.z.object({
        count: import_zod2.z.number().int().min(1).max(100),
        plan: import_zod2.z.enum(["day", "week", "month", "lifetime"]),
        maxDevices: import_zod2.z.number().int().min(1).max(20),
        note: import_zod2.z.string().max(255).optional()
      })).mutation(async ({ ctx, input }) => {
        try {
          const codes = await createCodes({ ...input, createdBy: ctx.user.id });
          return { codes, createdCount: codes.length };
        } catch (error) {
          return mapServiceError(error);
        }
      }),
      setSuspended: adminProcedure.input(import_zod2.z.object({ id: import_zod2.z.number().int().positive(), suspended: import_zod2.z.boolean() })).mutation(async ({ input }) => {
        try {
          await setCodeSuspended(input.id, input.suspended);
          return { success: true };
        } catch (error) {
          return mapServiceError(error);
        }
      }),
      resetDevices: adminProcedure.input(import_zod2.z.object({ id: import_zod2.z.number().int().positive() })).mutation(async ({ input }) => {
        try {
          await resetCodeDevices(input.id);
          return { success: true };
        } catch (error) {
          return mapServiceError(error);
        }
      })
    })
  })
});

// server/_core/context.ts
async function createContext(opts) {
  let user = null;
  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    user = null;
  }
  return {
    req: opts.req,
    res: opts.res,
    user
  };
}

// server/_core/app.ts
function createApp() {
  const app2 = (0, import_express.default)();
  app2.set("trust proxy", 1);
  app2.use(import_express.default.json({ limit: "50mb" }));
  app2.use(import_express.default.urlencoded({ limit: "50mb", extended: true }));
  app2.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app2.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  registerOAuthRoutes(app2);
  app2.use(
    "/api/trpc",
    (0, import_express2.createExpressMiddleware)({
      router: appRouter,
      createContext
    })
  );
  return app2;
}

// api-entry.ts
var app = createApp();
function handler(req, res) {
  return app(req, res);
}
