import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { root, settings } from "../src/infra/settings";

export function openWindow(url: string) {
  const dirs = [
    process.env["ProgramFiles(x86)"],
    process.env.ProgramFiles,
    process.env.LOCALAPPDATA,
  ].filter((s): s is string => !!s);
  const browser = dirs
    .flatMap((d) =>
      [
        "Microsoft/Edge/Application/msedge.exe",
        "Google/Chrome/Application/chrome.exe",
      ].map((s) => join(d, s)),
    )
    .find((s) => existsSync(s));
  const target =
    browser ??
    (process.platform === "win32"
      ? "explorer.exe"
      : process.platform === "darwin"
        ? "open"
        : "xdg-open");
  const args = browser
    ? [
        "--app=" + url,
        "--user-data-dir=" + join(settings.data, "app-window-profile"),
        "--window-size=1380,835",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-extensions",
        "--disable-sync",
        "--disable-background-mode",
      ]
    : [url];
  const child = spawn(target, args, {
    stdio: "ignore",
    detached: true,
    windowsHide: false,
  });
  child.unref();
  if (browser) void watchWindowIcon(child);
}

// Keep the optional native binding out of the TypeScript build on hosts
// where npm omitted it. Only integer Win32 handles and metrics cross here.
type User32 = {
  func(signature: string): (...args: (string | number | number[])[]) => number;
};

// Chromium can upscale a small favicon for the taskbar. Use the actual window
// DPI and keep the two icon handles alive for the lifetime of this session.
export async function watchWindowIcon(
  browser: Pick<ChildProcess, "pid" | "exitCode">,
) {
  const path = join(root, "src/frontend/assets/ExamDesk.ico");
  if (process.platform !== "win32" || !browser.pid || !existsSync(path)) return;

  try {
    const optionalModule: string = "koffi";
    const { load }: { load(name: string): User32 } = await import(
      optionalModule
    );
    const user = load("user32.dll");
    const find = user.func(
      "uintptr_t __stdcall FindWindowExW(uintptr_t, uintptr_t, str16, str16)",
    );
    const owner = user.func(
      "uint32_t __stdcall GetWindowThreadProcessId(uintptr_t, _Out_ uint32_t *)",
    );
    const dpi = user.func("uint __stdcall GetDpiForWindow(uintptr_t)");
    const metric = user.func("int __stdcall GetSystemMetricsForDpi(int, uint)");
    const loadImage = user.func(
      "uintptr_t __stdcall LoadImageW(uintptr_t, str16, uint, int, int, uint)",
    );
    const send = user.func(
      "intptr_t __stdcall SendMessageTimeoutW(uintptr_t, uint, uintptr_t, uintptr_t, uint, uint, _Out_ uintptr_t *)",
    );
    const icons = new Map<number, number>();
    const WM_GETICON = 0x7f,
      WM_SETICON = 0x80;
    const SM_CXSMICON = 49,
      SM_CXICON = 11;
    const IMAGE_ICON = 1,
      LR_LOADFROMFILE = 0x10,
      SMTO_ABORTIFHUNG = 2;
    const title = "ExamDesk · Xếp lịch thi";

    while (browser.exitCode === null) {
      let hwnd = 0;
      while ((hwnd = find(0, hwnd, "Chrome_WidgetWin_1", title))) {
        const pid = [0];
        owner(hwnd, pid);
        if (pid[0] !== browser.pid) continue;
        const scale = dpi(hwnd);
        for (const [kind, key] of [SM_CXSMICON, SM_CXICON].entries()) {
          const size = metric(key, scale);
          if (!size) continue;
          if (!icons.has(size)) {
            const icon = loadImage(
              0,
              path,
              IMAGE_ICON,
              size,
              size,
              LR_LOADFROMFILE,
            );
            if (icon) icons.set(size, icon);
          }
          const icon = icons.get(size);
          const current = [0];
          if (
            icon &&
            send(hwnd, WM_GETICON, kind, 0, SMTO_ABORTIFHUNG, 50, current) &&
            current[0] !== icon
          )
            send(hwnd, WM_SETICON, kind, icon, SMTO_ABORTIFHUNG, 50, current);
        }
      }
      // Recheck after Chromium finishes loading the favicon or the DPI changes.
      await wait(icons.size ? 2500 : 300, undefined, { ref: false });
    }
  } catch {
    // Native support is optional. The browser still provides the SVG favicon.
  }
}
