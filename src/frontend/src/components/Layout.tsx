import { useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  LayoutGrid,
  FileUp,
  BookOpen,
  Clock3,
  DoorOpen,
  CalendarClock,
  CalendarCheck2,
  ChartNoAxesColumn,
  History as Past,
  CircleHelp,
  PanelLeft,
  Download,
  Plus,
  ArrowRight,
  Play,
  CalendarDays,
  RotateCw,
  X,
  Check,
  Square,
  Menu,
  FilePlus2,
  FlaskConical,
  Sun,
  Moon,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { useDesk, reset, valid, update } from "../entities/store";
import { inspectDraft, inspectStagedFiles } from "../entities/diagnostics";
import { labels, editors, type View } from "../types/catalog";
import { navigate, review, sample, useExam } from "../hooks/useExam";
import { Home, Help, Enrollments } from "../screens/Home";
import { Sources, Templates } from "../screens/Sources";
import { Editor } from "../screens/Editor";
import { Review } from "../screens/Review";
import { Results, Compare } from "../screens/Results";
import { History } from "../screens/History";
import { Audit } from "../screens/Audit";
import {
  AlertBanner,
  Badge,
  Button,
  IconTile,
  Kbd,
  ModalDialog,
  cn,
} from "./ui";

const icons = {
  home: LayoutGrid,
  sources: FileUp,
  courses: BookOpen,
  slots: Clock3,
  rooms: DoorOpen,
  audit: ShieldCheck,
  review: CalendarClock,
  results: CalendarCheck2,
  compare: ChartNoAxesColumn,
  history: Past,
  help: CircleHelp,
};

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

export function Layout() {
  const {
    view,
    draft,
    uploads,
    dirty,
    busy,
    error,
    message,
    pending,
    batch,
    selected,
    solving,
  } = useDesk(
    useShallow((s) => ({
      view: s.view,
      draft: s.draft,
      uploads: s.uploads,
      dirty: s.dirty || s.uploads.some(Boolean),
      busy: s.busy,
      error: s.error,
      message: s.message,
      pending: s.pending.length,
      batch: s.batch,
      selected: s.selected,
      solving: !!s.progress,
    })),
  );
  const { init, run, retry, cancel, exportCsv } = useExam();
  const counts = {
    courses: draft.courses.length,
    slots: draft.slots.length,
    rooms: draft.rooms.length,
  };

  const draftHealth = useMemo(() => inspectDraft(draft), [draft]);
  const stagedHealth = useMemo(
    () => (uploads.some(Boolean) ? inspectStagedFiles(uploads, draft) : null),
    [uploads, draft],
  );

  const [small, collapse] = useState(false);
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

  const [drawer, setDrawer] = useState(false);
  const [dialog, show] = useState<
    "reset" | "sample" | "templates" | "summary" | null
  >(null);
  const [plan, setPlan] = useState(false);

  const active = batch?.runs.filter(valid)[selected];
  const editing = editors.some((k) => k === view);
  const step =
    editing || view === "sources" || view === "audit"
      ? 1
      : view === "review"
        ? 2
        : view === "results" || view === "compare"
          ? 3
          : 0;
  const isReady = init.data?.dbReady;
  const close = () => show(null);

  function chooseSample() {
    if (dirty) show("sample");
    else void sample();
  }

  useEffect(() => {
    if (!drawer) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [drawer]);

  function nav(key: View) {
    const Icon = icons[key];
    const count = editors.find((v) => v === key);
    const current = key === view;
    const viewHealth = count ? draftHealth.byView[count] : null;
    const hasRows = count ? counts[count] > 0 : false;
    const showErrDot =
      (hasRows && (viewHealth?.errors ?? 0) > 0) ||
      (key === "sources" && (stagedHealth?.errorCount ?? 0) > 0);
    const showWarnDot =
      !showErrDot &&
      ((hasRows && (viewHealth?.warnings ?? 0) > 0) ||
        (key === "sources" && (stagedHealth?.warningCount ?? 0) > 0));

    return (
      <button
        key={key}
        type="button"
        title={labels[key]}
        data-nav={key}
        disabled={busy}
        aria-label={labels[key]}
        aria-current={current ? "page" : undefined}
        onClick={() => {
          setDrawer(false);
          setPlan(false);
          navigate(key);
        }}
        className={cn(
          "group relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-all duration-150 cursor-pointer select-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40",
          "disabled:opacity-45 disabled:pointer-events-none",
          small && "lg:justify-center lg:px-0",
          current
            ? "bg-indigo-50/95 text-indigo-700 ring-1 ring-inset ring-indigo-500/20 shadow-[0_1px_2px_rgba(79,70,229,0.06)] before:absolute before:left-0 before:h-4 before:w-1 before:rounded-r-full before:bg-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-400/25 dark:before:bg-indigo-400"
            : "text-slate-600 hover:bg-slate-100/85 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100",
        )}
      >
        <Icon
          className={cn(
            "size-4 shrink-0 transition-colors",
            current
              ? "text-indigo-600 dark:text-indigo-400"
              : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300",
          )}
        />
        <span
          className={cn("truncate flex-1 text-left", small && "lg:sr-only")}
        >
          {labels[key]}
        </span>
        {(showErrDot || showWarnDot) && (
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              small && "lg:absolute lg:top-2 lg:right-2",
              showErrDot ? "bg-rose-500" : "bg-amber-500",
            )}
          />
        )}
        {count && (
          <b
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
              small && "lg:hidden",
              current
                ? "bg-indigo-600/12 text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-200"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
            )}
          >
            {counts[count]}
          </b>
        )}
        {key === "audit" && (
          <b
            className={cn(
              "rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums",
              small && "lg:hidden",
              (stagedHealth?.errorCount ?? 0) > 0 ||
                (counts.courses > 0 && draftHealth.errorCount > 0)
                ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                : counts.courses > 0 && draftHealth.errorCount === 0
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
            )}
          >
            {(stagedHealth?.errorCount ?? 0) > 0
              ? `${stagedHealth!.errorCount} lỗi`
              : counts.courses > 0
                ? draftHealth.errorCount > 0
                  ? `${draftHealth.errorCount} lỗi`
                  : "Đạt"
                : "Quét"}
          </b>
        )}
        {key === "help" && <Kbd className={cn(small && "lg:hidden")}>F1</Kbd>}
      </button>
    );
  }

  function dashboard() {
    return (
      <Home
        onSample={chooseSample}
        onSummary={() => show("summary")}
        onTemplates={() => show("templates")}
        onPlan={() => {
          setPlan(true);
          navigate("slots");
        }}
        connected={!!isReady}
        connecting={init.isPending}
      />
    );
  }

  function screen() {
    switch (view) {
      case "home":
        return dashboard();
      case "help":
        return <Help onSample={chooseSample} />;
      case "sources":
        return <Sources />;
      case "courses":
      case "slots":
      case "rooms":
        return (
          <Editor
            key={view}
            tab={view}
            startPlanning={view === "slots" && plan}
            onPlanOpened={() => setPlan(false)}
          />
        );
      case "audit":
        return <Audit />;
      case "review":
        return (
          <Review ready={!!init.data?.rlReady} version={init.data?.rlVersion} />
        );
      case "results":
        return batch && active ? (
          <Results batch={batch} run={active} />
        ) : (
          dashboard()
        );
      case "compare":
        return batch ? <Compare batch={batch} /> : dashboard();
      case "history":
        return <History />;
    }
  }

  const firstDraftError = draftHealth.issues.find(
    (i) => i.severity === "error",
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-slate-50/90 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      {drawer && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setDrawer(false)}
          aria-label="Đóng điều hướng"
        />
      )}

      <aside
        id="sidebar"
        aria-label="Thanh bên"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/85 bg-white/95 backdrop-blur-xl transition-all duration-200 dark:border-slate-800/85 dark:bg-[#0d121f]/95 lg:static lg:z-20",
          small ? "w-[260px] lg:w-[72px]" : "w-[260px]",
          drawer
            ? "translate-x-0 shadow-2xl"
            : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div
          className={cn(
            "flex h-15 shrink-0 items-center justify-between border-b border-slate-200/75 px-3.5 dark:border-slate-800/80",
            small && "lg:justify-center lg:px-2",
          )}
        >
          <button
            type="button"
            onClick={() => {
              setDrawer(false);
              navigate("home");
            }}
            aria-label="ExamDesk"
            className="group inline-flex items-center gap-2.5 rounded-xl p-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
          >
            <span className="grid size-8.5 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 text-white shadow-[0_2px_8px_rgba(79,70,229,0.35),inset_0_1px_0_rgba(255,255,255,0.25)] transition-transform duration-150 group-hover:scale-[1.03]">
              <CalendarCheck2 className="size-4.5" strokeWidth={2.25} />
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-2",
                small && "lg:hidden",
              )}
            >
              <strong className="text-[15.5px] font-bold tracking-[-0.025em] text-slate-900 dark:text-white">
                ExamDesk
              </strong>
              <Badge variant="indigo" className="px-1.5 py-0 text-[10.5px]">
                3.0
              </Badge>
            </span>
          </button>
          <Button
            variant="ghost"
            size="iconSm"
            className="lg:hidden"
            onClick={() => setDrawer(false)}
            aria-label="Đóng menu"
          >
            <X />
          </Button>
        </div>

        <nav
          aria-label="Điều hướng chính"
          className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-3.5"
        >
          {nav("home")}
          {nav("sources")}

          <h2
            className={cn(
              "mt-4 mb-1 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500",
              small && "lg:sr-only",
            )}
          >
            Dữ liệu đầu vào
          </h2>
          {small && (
            <div className="my-1.5 hidden h-px bg-slate-200/80 dark:bg-slate-800 lg:block" />
          )}
          {editors.map(nav)}
          {nav("audit")}

          <h2
            className={cn(
              "mt-4 mb-1 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500",
              small && "lg:sr-only",
            )}
          >
            Lập lịch
          </h2>
          {small && (
            <div className="my-1.5 hidden h-px bg-slate-200/80 dark:bg-slate-800 lg:block" />
          )}
          {nav("review")}
          {active && nav("results")}
          {batch && nav("compare")}
          {nav("history")}

          <div className="mt-auto pt-3">{nav("help")}</div>
        </nav>

        <div className="border-t border-slate-200/75 p-3 dark:border-slate-800/80">
          <div
            title={init.data?.dbError || "Trạng thái kết nối MongoDB"}
            className={cn(
              "flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400",
              small && "lg:justify-center lg:px-0",
            )}
          >
            <span className="relative flex size-2 shrink-0">
              {isReady && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              )}
              <i
                className={cn(
                  "relative inline-flex size-2 rounded-full",
                  init.isPending
                    ? "bg-amber-400"
                    : isReady
                      ? "bg-emerald-500"
                      : "bg-slate-400 dark:bg-slate-600",
                )}
              />
            </span>
            <div className={cn("min-w-0 flex-1", small && "lg:hidden")}>
              <span className="block truncate font-medium text-slate-700 dark:text-slate-300">
                {init.isPending
                  ? "Đang kết nối…"
                  : isReady
                    ? "MongoDB đã kết nối"
                    : "Chưa kết nối MongoDB"}
              </span>
              {init.data?.rlReady && (
                <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400">
                  <Sparkles className="size-3" />
                  Deep RL sẵn sàng
                </span>
              )}
            </div>
          </div>
        </div>
      </aside>

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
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
              batch &&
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
                  <span className="md:hidden">
                    CSV {byRoom ? "phòng" : "môn"}
                  </span>
                </Button>
              ))}
          </div>
        </header>

        <section
          key={view}
          className="relative flex-1 overflow-y-auto bg-[radial-gradient(ellipse_75%_40%_at_50%_-10%,rgba(99,102,241,0.08),transparent)] dark:bg-[radial-gradient(ellipse_75%_40%_at_50%_-10%,rgba(99,102,241,0.14),transparent)]"
        >
          <div className="mx-auto w-full max-w-[1360px] space-y-5 px-4 py-5 sm:px-6 lg:px-8">
            {step > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white/90 px-2.5 py-2 shadow-2xs dark:border-slate-800/85 dark:bg-[#111726]/90">
                <div
                  aria-label="Quy trình xếp lịch"
                  className="inline-flex flex-wrap items-center gap-1.5"
                >
                  {[
                    "Nhập dữ liệu",
                    "Kiểm tra và xếp lịch",
                    "Xem và xuất lịch",
                  ].map((x, i) => {
                    const done = i + 1 < step;
                    const current = step === i + 1;
                    return (
                      <span
                        key={x}
                        aria-current={current ? "step" : undefined}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors",
                          current
                            ? "bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500"
                            : done
                              ? "bg-emerald-50/90 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "text-slate-500 dark:text-slate-400",
                        )}
                      >
                        <i
                          className={cn(
                            "inline-grid size-4.5 place-items-center rounded-full text-[11px] font-bold not-italic tabular-nums",
                            current
                              ? "bg-white/20 text-white"
                              : done
                                ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                                : "bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
                          )}
                        >
                          {done ? <Check className="size-3" /> : i + 1}
                        </i>
                        {x}
                      </span>
                    );
                  })}
                </div>

                {editing && (
                  <div className="hidden sm:flex items-center pr-1">
                    {draftHealth.errorCount === 0 ? (
                      <Badge variant="success" className="py-1">
                        <ShieldCheck className="size-3.5" />3 bảng sẵn sàng xếp
                        lịch
                      </Badge>
                    ) : firstDraftError ? (
                      <button
                        type="button"
                        onClick={() => {
                          update({ row: firstDraftError.row ?? 0 });
                          navigate(firstDraftError.view);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20 transition-colors hover:bg-rose-100 cursor-pointer dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30"
                      >
                        <ShieldAlert className="size-3.5" />
                        {draftHealth.errorCount} mục cần bổ sung ·{" "}
                        {labels[firstDraftError.view]}
                      </button>
                    ) : null}
                  </div>
                )}
              </div>
            )}

            {error && (
              <AlertBanner
                variant="error"
                onDismiss={() => update({ error: "" })}
              >
                {error}
              </AlertBanner>
            )}

            {pending > 0 && (
              <AlertBanner
                variant="warning"
                action={
                  <Button
                    id="btn-retry-save"
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={retry}
                  >
                    <RotateCw />
                    Lưu lại vào Lịch sử
                  </Button>
                }
              >
                Còn {pending} đợt chưa lưu. Giữ cửa sổ mở để thử lại.
              </AlertBanner>
            )}

            {screen()}

            <div
              role="status"
              className={
                step > 0 && message && message !== "Sẵn sàng" && !error
                  ? "inline-flex items-center gap-2 rounded-xl border border-indigo-200/70 bg-indigo-50/80 px-3.5 py-2 text-xs font-medium text-indigo-700 dark:border-indigo-400/25 dark:bg-indigo-500/10 dark:text-indigo-300"
                  : "sr-only"
              }
            >
              {message}
            </div>
          </div>
        </section>
      </main>

      {dialog === "summary" && (
        <ModalDialog title="Lượt dự thi" close={close}>
          <Enrollments />
        </ModalDialog>
      )}

      {dialog === "templates" && (
        <ModalDialog title="Tải tệp mẫu" close={close}>
          <p className="text-[13.5px] text-slate-500 dark:text-slate-400">
            Chọn mẫu CSV cần dùng. Mỗi tệp có sẵn tiêu đề các cột chuẩn UTF-8.
          </p>
          <Templates />
        </ModalDialog>
      )}

      {(dialog === "reset" || dialog === "sample") && (
        <ModalDialog
          title={dialog === "reset" ? "Tạo kỳ thi mới?" : "Dùng dữ liệu mẫu?"}
          close={close}
        >
          <div className="flex items-start gap-3.5">
            <IconTile tone={dialog === "reset" ? "rose" : "indigo"} size="lg">
              {dialog === "reset" ? <FilePlus2 /> : <FlaskConical />}
            </IconTile>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {dialog === "reset"
                ? "Bản nháp và tệp chờ nhập sẽ bị xóa."
                : "6 môn, 4 ca và 3 phòng mẫu sẽ thay thế bản nháp hiện tại."}{" "}
              Các lịch đã lưu được giữ nguyên.
            </p>
          </div>
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/80 pt-4 dark:border-slate-800">
            <Button variant="secondary" onClick={close}>
              Giữ bản nháp
            </Button>
            <Button
              variant={dialog === "reset" ? "danger" : "primary"}
              disabled={busy}
              onClick={() => {
                close();
                if (dialog === "reset") reset();
                else void sample();
              }}
            >
              {dialog === "reset"
                ? "Xóa nháp, tạo kỳ mới"
                : "Thay bằng dữ liệu mẫu"}
            </Button>
          </div>
        </ModalDialog>
      )}
    </div>
  );
}
