// Régression : le proxy renvoie 403 aux pays bloqués (SG) et laisse passer
// les autres vers next-intl. Sanity check : sans la règle, une requête SG
// doit passer, sinon le test ne détecterait rien.
//
// Usage : ./node_modules/.bin/tsx scripts/test-proxy-blocked-countries.ts

import { NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import proxy from "../src/proxy";
import { routing } from "../src/i18n/routing";

function req(path: string, country?: string) {
  const headers = new Headers({ "accept-language": "fr-FR" });
  if (country) headers.set("x-vercel-ip-country", country);
  return new NextRequest(new URL(path, "https://www.agoris.io"), { headers });
}

let failed = 0;
function check(label: string, ok: boolean, detail: string) {
  console.log(`${ok ? "OK  " : "FAIL"} ${label} (${detail})`);
  if (!ok) failed++;
}

async function main() {
const cases: Array<[string, string | undefined, boolean]> = [
  ["/contact", "SG", true],
  ["/en/salons/santexpo-paris", "SG", true],
  ["/", "sg", true],
  ["/contact", "FR", false],
  ["/salons/sial-paris", "US", false],
  ["/contact", undefined, false],
];
for (const [path, country, blocked] of cases) {
  const res = await proxy(req(path, country));
  check(`${country ?? "sans pays"} ${path}`, (res.status === 403) === blocked, `status ${res.status}`);
}

// Sanity check : le middleware d'origine (sans règle) laisse passer SG.
const original = await createMiddleware(routing)(req("/contact", "SG"));
check("sanity : sans la règle, SG passe", original.status !== 403, `status ${original.status}`);

if (failed) {
  console.error(`${failed} échec(s)`);
  process.exit(1);
}
console.log("Tous les cas passent.");
}

main();
