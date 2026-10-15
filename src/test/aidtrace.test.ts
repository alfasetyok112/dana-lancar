import { describe, expect, it } from "vitest";
import { buildMemo, explorerTx } from "@/lib/solana";
import { hashDistribusi } from "@/lib/hash";
import { distribusiSchema } from "@/schemas";

describe("AidTrace rules", () => {
  it("memo marks mismatched amount as SELISIH", () => {
    expect(buildMemo({ id: "a", hash: "h", jenis: "selisih", nominal: 500000 })).toBe("AidTrace|v1|a|h|SELISIH|500000");
  });
  it("explorer link is locked to devnet", () => {
    expect(explorerTx("sig")).toContain("?cluster=devnet");
  });
  it("salt changes the hash", async () => {
    const base = { id: "1", penerima_id: "2", nominal: 100, tahap: "Tahap 1" };
    expect(await hashDistribusi({ ...base, salt: "x" })).not.toBe(await hashDistribusi({ ...base, salt: "y" }));
  });
  it("rejects zero nominal", () => {
    expect(distribusiSchema.safeParse({ penerima_id: crypto.randomUUID(), nominal: 0, tahap: "Tahap 1" }).success).toBe(false);
  });
});
