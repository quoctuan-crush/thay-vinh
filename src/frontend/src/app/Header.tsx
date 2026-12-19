import { useEffect, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  PanelLeft,
  Download,
  Plus,
  ArrowRight,
  Play,
  CalendarDays,
  Square,
  Menu,
  Sun,
  Moon,
} from "lucide-react";
import { useDesk, reset } from "../store/exam.store";
import { labels } from "./navigation";
import { review } from "./navigate";
import { Button } from "../components/ui";
import type { useExam } from "./useExam";

function Today() {
  const date = new Date();
  return (
    <span className="hidden xl:inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
      <CalendarDays className="size-3.5 text-indigo-500 dark:text-indigo-400" />
      {new Intl.DateTimeFormat("vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(date)}
    </span>
  );
}

type HeaderProps = Pick<
  ReturnType<typeof useExam>,
  "run" | "cancel" | "exportCsv"
> & {
  small: boolean;
  drawer: boolean;
  collapse: (value: boolean) => void;
  setDrawer: (open: boolean) => void;
  show: (dialog: "reset") => void;
  step: number;
  editing: boolean;
  active: boolean;
};
export function Header({
  small,
  drawer,
  collapse,
  setDrawer,
  show,
  step,
  editing,
  active,
  run,
  cancel,
  exportCsv,
}: HeaderProps) {
  const { view, busy, dirty, solving } = useDesk(
    useShallow((s) => ({
      view: s.view,
      busy: s.busy,
      dirty: s.dirty || s.uploads.some(Boolean),
      solving: !!s.progress,
    })),
  );
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem("examdesk.theme");
      if (saved === "dark" || saved === "light") return saved;
      if (document.documentElement.dataset.theme === "dark") return "dark";
    } catch {
      /* Ignore storage restrictions in embedded or test environments. */
    }
    return "light";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("examdesk.theme", theme);
      localStorage.setItem("examReport.dark", String(theme === "dark"));
    } catch {
      /* Ignore storage restrictions. */
    }
  }, [theme]);

  return (
    <header className="sticky top-0 z-30 flex h-15 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800/85 dark:bg-[#0d121f]/80">
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          variant="ghost"
          size="iconSm"
          className="hidden lg:inline-flex"
          aria-label={small ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
          title={small ? "Mở rộng" : "Thu gọn"}
          onClick={() => collapse(!small)}
        >
          <PanelLeft />
        </Button>
        <Button
          variant="ghost"
          size="iconSm"
          className="lg:hidden"
          aria-label="Mở menu"
          aria-expanded={drawer}
          aria-controls="sidebar"
          onClick={() => setDrawer(true)}
        >
          <Menu />
        </Button>
        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />
        <h1 className="truncate text-[15.5px] font-semibold tracking-[-0.015em] text-slate-900 dark:text-white">
          {labels[view]}
        </h1>
      </div>

      <div className="flex items-center gap-2" id="topbar-actions">
        {!step && <Today />}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title={
            theme === "dark"
              ? "Chuyển sang giao diện sáng"
              : "Chuyển sang giao diện tối"
          }
          aria-label={
            theme === "dark"
              ? "Chuyển sang giao diện sáng"
              : "Chuyển sang giao diện tối"
          }
        >
          {theme === "dark" ? <Sun /> : <Moon />}
        </Button>

        <Button
          variant={!step || view === "sources" ? "primary" : "secondary"}
          disabled={busy}
          onClick={() => (dirty ? show("reset") : reset())}
          aria-label="Kỳ thi mới"
        >
          <Plus />
          <span className="hidden sm:inline">Kỳ thi mới</span>
        </Button>

        {(editing || view === "audit") && (
          <Button
            id="cta-proceed"
            variant="primary"
            disabled={busy}
            onClick={review}
          >
            <span>Tiếp tục xếp lịch</span>
            <ArrowRight />
          </Button>
        )}

        {view === "review" &&
          (solving ? (
            <Button variant="danger" onClick={cancel}>
              <Square />
              <span>Dừng xếp lịch</span>
            </Button>
          ) : (
            <Button
              id="cta-solve"
              variant="primary"
              disabled={busy}
              onClick={run}
            >
              <Play />
              <span>Bắt đầu xếp lịch tự động</span>
            </Button>
          ))}

        {view === "results" &&
          active &&
          [false, true].map((byRoom) => (
            <Button
              key={String(byRoom)}
              id={byRoom ? "cta-export-room" : "cta-export-course"}
              disabled={busy}
              variant={byRoom ? "primary" : "secondary"}
              onClick={() => exportCsv(byRoom)}
            >
              <Download />
              <span className="hidden md:inline">
                Xuất CSV theo {byRoom ? "phòng" : "môn"}
              </span>
              <span className="md:hidden">CSV {byRoom ? "phòng" : "môn"}</span>
            </Button>
          ))}
      </div>
    </header>
  );
}
