import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROT = fileURLToPath(new URL("../../", import.meta.url));

/** Alle .ts- og .tsx-filer under mappa. */
function kildefiler(mappe: string): string[] {
  const full = join(ROT, mappe);
  return readdirSync(full).flatMap((navn) => {
    const sti = join(full, navn);
    if (statSync(sti).isDirectory()) return kildefiler(relative(ROT, sti));
    return /\.tsx?$/.test(navn) ? [relative(ROT, sti).split(sep).join("/")] : [];
  });
}

const les = (fil: string) => readFileSync(join(ROT, fil), "utf8");

describe("grensene for KI-klienten (4.4, AD-8, AD-14)", () => {
  it("/api/ki står bare i lib/ki/ (app/ utenom app/api/, components/ og lib/)", () => {
    const filer = [...kildefiler("app"), ...kildefiler("components"), ...kildefiler("lib")]
      .filter((fil) => !fil.startsWith("app/api/"));
    const treff = filer.filter((fil) => les(fil).includes("/api/ki"));
    expect(treff.length).toBeGreaterThan(0);
    expect(treff.every((fil) => fil.startsWith("lib/ki/"))).toBe(true);
  });

  const kiFiler = kildefiler("lib/ki");

  it("lib/ki/ har kildefiler", () => {
    expect(kiFiler).toEqual(expect.arrayContaining(["lib/ki/klient.ts", "lib/ki/kallgrense.ts"]));
  });

  it.each(kiFiler)("%s importerer ikke butikken", (fil) => {
    expect(les(fil)).not.toMatch(/from\s+["'](@\/lib\/store|(\.\.\/)+store)/);
    expect(les(fil)).not.toMatch(/import\(\s*["'](@\/lib\/store|(\.\.\/)+store)/);
  });

  it.each(kiFiler)("%s har ingen logging, mock, NEXT_PUBLIC_ eller deling mellom faner", (fil) => {
    const kilde = les(fil);
    for (const forbudt of [
      "console.",
      "x-ki-mock",
      "NEXT_PUBLIC_",
      "localStorage",
      "sessionStorage",
      "BroadcastChannel",
    ]) {
      expect(kilde, forbudt).not.toContain(forbudt);
    }
  });
});
