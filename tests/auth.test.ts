import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, signToken } from "../lib/auth";
import jwt from "jsonwebtoken";

describe("auth helpers", () => {
  it("hashes passwords and verifies the correct one only", async () => {
    const hash = await hashPassword("correct-horse-battery");
    expect(hash).not.toBe("correct-horse-battery");
    expect(await verifyPassword("correct-horse-battery", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("signs a JWT that decodes to the user id", () => {
    const token = signToken("user_123");
    const payload = jwt.verify(token, "dev-only-secret-change-in-production") as { sub: string };
    expect(payload.sub).toBe("user_123");
  });
});
