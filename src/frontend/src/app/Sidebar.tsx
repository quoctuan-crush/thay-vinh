import {
  selectDraftReport,
  selectFileReport,
} from "../features/validation/selectors";
import logo from "../../assets/ExamDesk.svg";
import { useMemo } from "react";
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
  X,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { useDesk, valid } from "../store/exam.store";
import { labels, editors, type View } from "./navigation";
import { navigate } from "./navigate";
import { Badge, Button, Kbd, cn } from "../components/ui";
import type { useExam } from "./useExam";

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

interface SidebarProps {
  small: boolean;
  drawer: boolean;
  setDrawer: (open: boolean) => void;
  setPlan: (value: boolean) => void;
  init: ReturnType<typeof useExam>["init"];
}
export function Sidebar({
  small,
  drawer,
  setDrawer,
  setPlan,
  init,
}: SidebarProps) {
  const {
    view,
    draft,
    uploads,
    busy,

    batch,
    selected,
  } = useDesk(
    useShallow((s) => ({
      view: s.view,
      draft: s.draft,
      uploads: s.uploads,
      busy: s.busy,
      batch: s.batch,
      selected: s.selected,
    })),
  );
  const counts = {
    courses: draft.courses.length,
    slots: draft.slots.length,
    rooms: draft.rooms.length,
  };

  const draftHealth = useMemo(() => selectDraftReport(draft), [draft]);
  const stagedHealth = useMemo(
    () => (uploads.some(Boolean) ? selectFileReport(uploads, draft) : null),
    [uploads, draft],
  );

  const active = batch?.runs.filter(valid)[selected];
  const isReady = init.data?.dbReady;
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

  return (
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
          className="inline-flex items-center gap-2.5 rounded-xl p-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
        >
          <img
            src={logo}
            width={34}
            height={34}
            alt=""
            className="size-8.5 shrink-0 rounded-xl shadow-[0_1px_3px_rgba(61,45,172,0.16)]"
          />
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
          title={
            init.data?.dbError ||
            init.data?.dbName ||
            "Trạng thái kết nối MongoDB"
          }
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
  );
}
