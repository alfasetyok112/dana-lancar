import { describe, expect, it } from "vitest";
import { buildMemo, explorerTx } from "@/lib/solana";
import { hashDistribusi, merkleRoot } from "@/lib/hash";
import { distribusiSchema } from "@/schemas";

describe("AidTrace rules", () => {
  it("memo marks mismatched amount as SELISIH", () => {
    expect(buildMemo({ id: "a", hash: "h", tahap: "Tahap 1", jenis: "selisih", nominal: 500000, nonce: "n1" })).toBe("AidTrace|v2|devnet|a|h|Tahap 1|SELISIH|500000|n1");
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
  it("memo carries cluster and nonce, never a name", () => {
    const m = buildMemo({ id: "a", hash: "h", tahap: "Tahap 1", jenis: "utuh", nominal: 1, nonce: "abc" });
    expect(m.split("|")[2]).toBe("devnet");
    expect(m.endsWith("|abc")).toBe(true);
  });
  it("merkle root changes when any record hash changes", async () => {
    expect(await merkleRoot(["a", "b", "c"])).not.toBe(await merkleRoot(["a", "b", "d"]));
  });
});
