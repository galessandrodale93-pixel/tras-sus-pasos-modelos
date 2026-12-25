// Corre todas las pruebas de esta carpeta (*.prueba.ts). Uso: node pruebas/corre.mjs   (no toca nada real ni usa claves)
import { build } from "esbuild";
import { readdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const aca = dirname(fileURLToPath(import.meta.url)), sale = mkdtempSync(join(tmpdir(), "pruebas-"));
const L = readdirSync(aca).filter((f) => f.endsWith(".prueba.ts"));
await build({ entryPoints: L.map((f) => join(aca, f)), bundle: true, platform: "node", format: "esm", outdir: sale, outExtension: { ".js": ".mjs" }, logLevel: "error", plugins: [{ name: "wix", setup(b) { b.onResolve({ filter: /^@wix\// }, () => ({ path: join(aca, "wix.js") })); } }] });
const r = spawnSync(process.execPath, ["--test", ...L.map((f) => join(sale, f.replace(/\.ts$/, ".mjs")))], { stdio: "inherit", env: { ...process.env, WEB: join(aca, "../../habitat-web") } });
process.exit(r.status ?? 1);
