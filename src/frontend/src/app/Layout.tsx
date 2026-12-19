import { selectDraftReport } from "../features/validation/selectors";
import { useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  RotateCw,
  Check,
  FilePlus2,
  FlaskConical,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { useDesk, reset, valid, update } from "../store/exam.store";
import { labels, editors } from "./navigation";
import { navigate, sample } from "./navigate";
import { Home } from "../features/dashboard/DashboardPage";
import { Sources } from "../features/import/ImportPage";
import { Editor } from "../features/catalog/Editor";
import { Review } from "../features/scheduling/SchedulingPage";
import { Results } from "../features/results/ResultsPage";
import { History } from "../features/history/HistoryPage";
import { Audit } from "../features/validation/ValidationPage";
import {
  AlertBanner,
  Badge,
  Button,
  IconTile,
  ModalDialog,
  cn,
} from "../components/ui";
import { useExam } from "./useExam";
import { Help } from "../features/dashboard/Help";
import { Enrollments } from "../features/dashboard/Enrollments";
import { Templates } from "../features/import/Templates";
import { Compare } from "../features/results/ComparePage";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";

export function Layout() {
  const { view, draft, dirty, busy, error, message, pending, batch, selected } =
    useDesk(
      useShallow((s) => ({
        view: s.view,
        draft: s.draft,
        dirty: s.dirty || s.uploads.some(Boolean),
        busy: s.busy,
        error: s.error,
        message: s.message,
        pending: s.pending.length,
        batch: s.batch,
        selected: s.selected,
      })),
    );
  const { init, run, retry, cancel, exportCsv } = useExam();
  const draftHealth = useMemo(() => selectDraftReport(draft), [draft]);
  const [small, collapse] = useState(false);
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
        return <History dbName={init.data?.dbName} />;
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

      <Sidebar {...{ small, drawer, setDrawer, setPlan, init }} />
      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          {...{
            small,
            drawer,
            collapse,
            setDrawer,
            show,
            step,
            editing,
            run,
            cancel,
            exportCsv,
          }}
          active={!!active}
        />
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
