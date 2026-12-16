/** Bootstrap from a clean checkout without a global TypeScript compiler. */
import { existsSync, statSync, readdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
function modified(path: string): number {
  if (!existsSync(path)) return 0;
  const stat = statSync(path);
  if (!stat.isDirectory()) return stat.mtimeMs;
  return readdirSync(path).reduce(
    (time, name) => Math.max(time, modified(join(path, name))),
    stat.mtimeMs,
  );
}
function npm(action: "ci" | "build") {
  const args =
    action === "ci" ? ["ci", "--no-fund", "--no-audit"] : ["run", "build"];
  const result = spawnSync(
    process.platform === "win32" ? "npm.cmd" : "npm",
    args,
    { stdio: "inherit", shell: process.platform === "win32" },
  );
  if (result.status !== 0) process.exit(1);
}
const launcher = "dist/backend/app/launcher.js";
const config = modified("package-lock.json");
if (
  !existsSync("node_modules/.bin/tsc") ||
  modified("node_modules/.package-lock.json") < config
)
  npm("ci");
if (
  !existsSync(launcher) ||
  !existsSync("dist/backend/app/main.js") ||
  !existsSync("dist/frontend/index.html") ||
  modified("dist/.built") <
    Math.max(
      config,
      modified("src"),
      modified("node_modules/.package-lock.json"),
    )
) {
  npm("build");
  writeFileSync("dist/.built", "ExamDesk");
}
const run = spawnSync(process.execPath, [launcher, ...process.argv.slice(2)], {
  stdio: "inherit",
});
process.exitCode = run.status ?? 1;
