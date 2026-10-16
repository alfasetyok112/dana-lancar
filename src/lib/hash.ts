export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function randomSaltHex(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Salted hash of a distribution record: sha256(id|penerima_id|nominal|tahap|salt). */
export function hashDistribusi(p: {
  id: string;
  penerima_id: string;
  nominal: number;
  tahap: string;
  salt: string;
}): Promise<string> {
  return sha256Hex([p.id, p.penerima_id, p.nominal, p.tahap, p.salt].join("|"));
}

/** Merkle root (SHA-256, duplicate last node on odd levels). Empty list → hash of "". */
export async function merkleRoot(leaves: string[]): Promise<string> {
  if (leaves.length === 0) return sha256Hex("");
  let level = leaves;
  while (level.length > 1) {
    const next: string[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const a = level[i] ?? "";
      next.push(await sha256Hex(a + (level[i + 1] ?? a)));
    }
    level = next;
  }
  return level[0] ?? "";
}
