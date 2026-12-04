import { describe, expect, it } from "vitest";
import { cocokId, shortId } from "@/lib/solana";

const A = "a1d00001-0000-4000-8000-000000000001";
const B = "a1d00001-0000-4000-8000-000000000002";

describe("tampilan ID pendek", () => {
  it("UUID dummy yang berawalan sama tetap tampil berbeda", () => {
    expect(shortId(A)).not.toBe(shortId(B));
    expect(shortId(A)).toBe("a1d0…0001");
  });
  it("hash dan signature tetap dipotong dari depan", () => {
    expect(shortId("abcdef0123456789", 10)).toBe("abcdef0123");
  });
  it("pencarian cocok dengan format tampilan, UUID penuh, dan bagian tengah", () => {
    expect(cocokId(A, "a1d0…0001")).toBe(true);
    expect(cocokId(B, "a1d0…0001")).toBe(false);
    expect(cocokId(A, A)).toBe(true);
    expect(cocokId(A, "a1d00001")).toBe(true);
    expect(cocokId(A, "a1d")).toBe(false);
  });
});
