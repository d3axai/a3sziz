import { describe, expect, it } from "vitest";
import {
  addPlanDuration,
  deriveStatus,
  generateActivationCode,
  hashValue,
  normalizeCode,
} from "./service";

describe("activation-code primitives", () => {
  it("generates a 96-bit code in the branded grouped format", () => {
    const code = generateActivationCode();
    expect(code).toMatch(/^6AZ-[A-F0-9]{6}(?:-[A-F0-9]{6}){3}$/);
    expect(normalizeCode(code)).toHaveLength(27); // 6AZ prefix + 24 random hex characters.
  });

  it("normalizes case and separators before hashing", () => {
    expect(normalizeCode("6az-aabbcc-ddeeff-001122-334455")).toBe("6AZAABBCCDDEEFF001122334455");
    expect(hashValue(normalizeCode("6az-aabbcc-ddeeff-001122-334455"))).toBe(
      hashValue("6AZAABBCCDDEEFF001122334455"),
    );
  });

  it("uses fixed day, week and 30-day month intervals; lifetime has no expiry", () => {
    const start = new Date("2026-01-01T12:00:00.000Z");
    expect(addPlanDuration("day", start)?.toISOString()).toBe("2026-01-02T12:00:00.000Z");
    expect(addPlanDuration("week", start)?.toISOString()).toBe("2026-01-08T12:00:00.000Z");
    expect(addPlanDuration("month", start)?.toISOString()).toBe("2026-01-31T12:00:00.000Z");
    expect(addPlanDuration("lifetime", start)).toBeNull();
  });

  it("derives suspended and expired states before active or ready", () => {
    const now = new Date("2026-04-01T00:00:00.000Z");
    expect(deriveStatus("suspended", null, null, now)).toBe("suspended");
    expect(deriveStatus("active", new Date("2026-03-31T23:59:59.000Z"), now, now)).toBe("expired");
    expect(deriveStatus("active", null, null, now)).toBe("ready");
    expect(deriveStatus("active", null, new Date("2026-03-30T00:00:00.000Z"), now)).toBe("active");
  });
});
