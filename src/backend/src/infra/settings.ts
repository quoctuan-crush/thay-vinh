import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { parse } from "yaml";

export const root = process.cwd();
const envFile = path.join(root, ".env");
if (existsSync(envFile)) loadEnvFile(envFile);
const source = parse(readFileSync(path.join(root, "config.yaml"), "utf8"));
function number(key: string, min: number, max: number, integer = true) {
  const value = source[key];
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isInteger(value))
  )
    throw Error("Sai config.yaml: " + key);
  return value;
}
export function port(value: string | number) {
  if (
    !/^\d{1,5}$/.test(String(value)) ||
    Number(value) < 1 ||
    Number(value) > 65535
  )
    throw Error("Cổng phải từ 1 đến 65535.");
  return Number(value);
}
export const settings = {
  port: port(source.port),
  mongoPort: port(source.mongo_port),
  solverThreads: number("solver_threads", 1, 8),
  idleMs: 1000 * number("idle_seconds", 10, 86400),
  closeMs: 1000 * number("close_delay_seconds", 0.1, 600, false),
  data: path.resolve(root, process.env.EXAM_DATA || ".runtime"),
  frontend: path.resolve(root, "dist/frontend"),
};
export function python() {
  const win = process.platform === "win32";
  const venv = path.resolve(root, ".venv");
  const local = path.join(venv, win ? "Scripts/python.exe" : "bin/python");
  const env = {
    ...process.env,
    PYTHONDONTWRITEBYTECODE: "1",
    EXAMDESK_SOLVER_THREADS: String(settings.solverThreads),
  };
  if (!existsSync(local)) return { exe: win ? "python" : "python3", env };
  // Bypass the Windows venv redirector so cancel targets the worker itself.
  if (win) {
    const base = readFileSync(path.join(venv, "pyvenv.cfg"), "utf8")
      .match(/^home\s*=\s*(.+)$/m)?.[1]
      ?.trim();
    if (base && existsSync(path.join(base, "python.exe")))
      return {
        exe: path.join(base, "python.exe"),
        env: { ...env, __PYVENV_LAUNCHER__: local },
      };
  }
  return { exe: local, env };
}
