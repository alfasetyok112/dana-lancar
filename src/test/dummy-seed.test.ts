import { describe, expect, it } from "vitest";
import { z } from "zod";
import seed from "@/data/dummy-seed.json";
import { requireDevnet } from "@/lib/solana";

describe("Requested dummy acceptance data", () => {
  it("has exactly eight fictional recipients with unique UUIDs", () => {
    expect(seed.penerima).toHaveLength(8);
    expect(new Set(seed.penerima.map(p => p.id)).size).toBe(8);
    for (const p of seed.penerima) expect(z.string().uuid().safeParse(p.id).success).toBe(true);
  });
  it("has fifteen distributions with five of each requested status", () => {
    expect(seed.distribusi).toHaveLength(15);
    for (const status of ["menunggu", "diterima_utuh", "selisih"]) {
      expect(seed.distribusi.filter(d => d.status === status)).toHaveLength(5);
    }
  });
  it("covers exactly three stages", () => {
    expect([...new Set(seed.distribusi.map(d => d.tahap))]).toEqual(["Tahap 1", "Tahap 2", "Tahap 3"]);
  });
  it("does not fabricate on-chain confirmation evidence", () => {
    for (const d of seed.distribusi) {
      expect(d.is_dummy).toBe(true);
      expect(d.tx_signature).toBeNull();
      expect(d.confirmed_at).toBeNull();
    }
  });
  it("uses a unique nonce per distribution", () => {
    expect(new Set(seed.distribusi.map(d => d.nonce)).size).toBe(15);
  });
  it("rejects mainnet and testnet and accepts only devnet genesis", () => {
    expect(() => requireDevnet("5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d")).toThrow();
    expect(() => requireDevnet("4uhcVJyU9pJkvQyS88uRDiswHXSCkY3zQawwpjk2NsNY")).toThrow();
    expect(() => requireDevnet("EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG")).not.toThrow();
  });
});