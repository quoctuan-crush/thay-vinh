import {
  openSync,
  closeSync,
  existsSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  unlinkSync,
} from "node:fs";
import { spawn } from "node:child_process";
import { join } from "node:path";
import { createServer } from "node:net";
import { setTimeout as wait } from "node:timers/promises";
import { openWindow } from "./window";
import { port, settings, root } from "../config/settings";

const session = join(settings.data, "desktop-app.json");
const noBrowser = process.argv.includes("--no-browser");
const url = (p: number) => "http://127.0.0.1:" + p;
async function ping(p: number, pid: number) {
  try {
    const res = await fetch(url(p) + "/api/heartbeat", {
      method: "POST",
      signal: AbortSignal.timeout(900),
    });
    return res.ok && (await res.json()).pid === pid;
  } catch {
    return false;
  }
}
async function reserve(p: number) {
  const server = createServer();
  return new Promise<number>((resolve, reject) => {
    server.once("error", reject).listen(p, "127.0.0.1", () => {
      const addr = server.address();
      if (!addr || typeof addr === "string")
        throw Error("Không xác định được cổng.");
      server.close(() => resolve(addr.port));
    });
  });
}
async function main() {
  const stop = process.argv.includes("--stop");
  if (existsSync(session)) {
    let info;
    try {
      info = JSON.parse(readFileSync(session, "utf8"));
    } catch {
      info = null;
    }
    if (
      info &&
      Number.isInteger(info.port) &&
      (await ping(info.port, info.pid))
    ) {
      if (!stop) {
        if (noBrowser) console.log(url(info.port));
        else openWindow(url(info.port));
        return;
      }
      const res = await fetch(url(info.port) + "/api/shutdown", {
        method: "POST",
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) throw Error("Chưa dừng được ứng dụng.");
      if (existsSync(session)) unlinkSync(session);
      return;
    }
  }
  if (stop) return;
  mkdirSync(settings.data, { recursive: true });
  const p = process.env.EXAMDESK_PORT
    ? port(process.env.EXAMDESK_PORT)
    : await reserve(settings.port).catch(() => reserve(0));
  const log = join(settings.data, "desktop-app.log");
  const fd = openSync(log, "a");
  const child = spawn(
    process.execPath,
    [join(__dirname, "..", "main.js"), String(p)],
    {
      cwd: root,
      stdio: ["ignore", fd, fd],
      detached: true,
      windowsHide: true,
      env: {
        ...process.env,
        EXAMDESK_AUTO_EXIT: noBrowser ? "0" : "1",
      },
    },
  );
  closeSync(fd);
  child.unref();
  const limit = Date.now() + 25000;
  while (child.pid && child.exitCode === null && Date.now() < limit) {
    if (await ping(p, child.pid)) {
      writeFileSync(session, JSON.stringify({ pid: child.pid, port: p }));
      if (noBrowser) console.log(url(p));
      return;
    }
    await wait(150);
  }
  child.kill();
  throw Error("Không mở được ExamDesk. Xem " + log);
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
