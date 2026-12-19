import { countSeats } from "./counts";
import { selectDraftReport, selectFileReport } from "../validation/selectors";
import { useMemo } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarPlus,
  CalendarCheck,
  ChevronRight,
  Clock3,
  DoorOpen,
  UsersRound,
  FileUp,
  PenLine,
  Download,
  Play,
  FlaskConical,
  ShieldCheck,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import calendar from "../../../assets/calendar.svg";
import { update, useDesk, valid } from "../../store/exam.store";
import { navigate } from "../../app/navigate";
import { editors, labels, type View } from "../../app/navigation";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  IconTile,
  cn,
  type TileTone,
} from "../../components/ui";
import { Recent } from "./Recent";

type HomeProps = {
  onSample: () => void;
  onTemplates: () => void;
  onPlan: () => void;
  onSummary: () => void;
  connected: boolean;
  connecting: boolean;
};

export function Home({
  onSample,
  onTemplates,
  onPlan,
  onSummary,
  connected,
  connecting,
}: HomeProps) {
  const draft = useDesk((s) => s.draft);
  const uploads = useDesk((s) => s.uploads);
  const busy = useDesk((s) => s.busy);
  const ready = useDesk((s) => s.batch?.runs.some(valid));
  const prepared = useDesk((s) => !!s.prepared);

  const draftHealth = useMemo(() => selectDraftReport(draft), [draft]);
  const stagedCount = uploads.filter(Boolean).length;
  const stagedReport = useMemo(
    () => (stagedCount > 0 ? selectFileReport(uploads, draft) : null),
    [stagedCount, uploads, draft],
  );

  const next: View = ready
    ? "results"
    : prepared
      ? "review"
      : draft.courses.length
        ? "courses"
        : "sources";
  const total = draft.courses.reduce((n, c) => n + countSeats(c), 0);

  const metrics: Array<{
    Icon: typeof BookOpen;
    title: string;
    count: number;
    tone: TileTone;
    open: () => void;
  }> = [
    {
      Icon: BookOpen,
      title: "Môn thi",
      count: draft.courses.length,
      tone: "indigo",
      open: () => navigate("courses"),
    },
    {
      Icon: Clock3,
      title: "Ca thi",
      count: draft.slots.length,
      tone: "sky",
      open: () => navigate("slots"),
    },
    {
      Icon: DoorOpen,
      title: "Phòng thi",
      count: draft.rooms.length,
      tone: "emerald",
      open: () => navigate("rooms"),
    },
    {
      Icon: UsersRound,
      title: "Lượt dự thi",
      count: total,
      tone: "amber",
      open: onSummary,
    },
  ];

  const quick: Array<{
    title: string;
    desc: string;
    Icon: typeof PenLine;
    tone: TileTone;
    open: () => void;
  }> = [
    {
      title: "Nhập trực tiếp",
      desc: "Điền môn, ca và phòng thi trên bảng",
      Icon: PenLine,
      tone: "indigo",
      open: () => navigate("courses"),
    },
    {
      title: "Kiểm tra sai sót dữ liệu",
      desc: "Quét lỗi tệp CSV, DIMACS, sức chứa và xung đột",
      Icon: ShieldCheck,
      tone: "amber",
      open: () => navigate("audit"),
    },
    {
      title: "Tạo nhanh ca thi",
      desc: "Thiết lập nhiều ca theo ngày và giờ",
      Icon: CalendarPlus,
      tone: "sky",
      open: onPlan,
    },
    {
      title: "Tải tệp mẫu",
      desc: "Lấy mẫu CSV để chuẩn bị dữ liệu",
      Icon: Download,
      tone: "emerald",
      open: onTemplates,
    },
  ];

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-gradient-to-br from-white via-indigo-50/45 to-sky-50/60 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_12px_32px_-12px_rgba(79,70,229,0.12)] sm:p-8 dark:border-slate-800/85 dark:from-[#111726] dark:via-indigo-950/28 dark:to-slate-900/85 dark:shadow-[0_12px_36px_-12px_rgba(0,0,0,0.65)]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#6366f11c_1px,transparent_1px)] [background-size:20px_20px] [mask-image:radial-gradient(ellipse_60%_60%_at_80%_40%,#000_20%,transparent_100%)]" />
        <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-indigo-500/12 blur-3xl dark:bg-indigo-500/18" />
        <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="indigo" className="px-2.5 py-1 text-xs">
                <FlaskConical className="size-3.5" />
                Graph Coloring · Deep RL
              </Badge>
              <Badge variant="sky" className="px-2.5 py-1 text-xs">
                <ShieldCheck className="size-3.5" />
                Kiểm định sai sót tự động
              </Badge>
            </div>
            <h2 className="text-2xl font-bold tracking-[-0.03em] text-slate-900 sm:text-[29px] dark:text-white">
              Xếp lịch thi tự động
            </h2>
            <p className="text-[14.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              Phân ca, xếp phòng, rà soát sai sót dữ liệu chéo giữa các tệp và
              tránh trùng lịch sinh viên bằng 9 bộ giải tối ưu kết hợp Double
              DQN.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
              <Button
                variant="primary"
                size="lg"
                disabled={busy}
                onClick={() => navigate(next)}
              >
                {next === "sources" ? (
                  <FileUp />
                ) : next === "results" ? (
                  <CalendarCheck />
                ) : (
                  <ArrowRight />
                )}
                {ready
                  ? "Xem lịch đã xếp"
                  : prepared
                    ? "Tiếp tục xếp lịch"
                    : draft.courses.length
                      ? "Tiếp tục kỳ thi"
                      : "Nhập dữ liệu"}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                disabled={busy}
                onClick={onSample}
              >
                <Play />
                Dùng dữ liệu mẫu
              </Button>
            </div>
          </div>

          <img
            className="w-full max-w-[340px] self-center select-none drop-shadow-sm lg:max-w-[395px]"
            src={calendar}
            alt=""
            fetchPriority="high"
          />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ Icon, title, count, tone, open }) => (
          <button
            key={title}
            type="button"
            disabled={busy}
            onClick={open}
            className="group relative flex items-center gap-4 rounded-2xl border border-slate-200/85 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03),0_8px_20px_-12px_rgba(15,23,42,0.06)] transition-all duration-150 hover:-translate-y-0.5 hover:border-indigo-300/85 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 disabled:opacity-45 disabled:pointer-events-none cursor-pointer dark:border-slate-800/85 dark:bg-[#111726] dark:hover:border-indigo-500/45"
          >
            <IconTile tone={tone} size="lg">
              <Icon />
            </IconTile>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                {title}
              </span>
              <strong className="mt-0.5 block text-2xl font-bold tracking-[-0.025em] tabular-nums text-slate-900 dark:text-white">
                {count.toLocaleString("vi-VN")}
              </strong>
            </span>
            <ArrowUpRight className="size-4 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-500" />
          </button>
        ))}
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IconTile
              size="sm"
              tone={
                (stagedReport?.errorCount ?? 0) > 0 ||
                (draft.courses.length > 0 && draftHealth.errorCount > 0)
                  ? "rose"
                  : draft.courses.length > 0 && draftHealth.errorCount === 0
                    ? "emerald"
                    : "indigo"
              }
            >
              {(stagedReport?.errorCount ?? 0) > 0 ||
              (draft.courses.length > 0 && draftHealth.errorCount > 0) ? (
                <ShieldAlert />
              ) : draftHealth.warningCount > 0 ? (
                <TriangleAlert />
              ) : (
                <ShieldCheck />
              )}
            </IconTile>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Trạm kiểm tra sai sót tệp & toàn vẹn dữ liệu
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {stagedReport
                  ? stagedReport.errorCount > 0
                    ? `Có ${stagedCount} tệp đang chờ nhập · Phát hiện ${stagedReport.errorCount} lỗi trong tệp`
                    : `Có ${stagedCount} tệp hợp lệ đang chờ nhập vào bảng`
                  : draft.courses.length === 0
                    ? "Tự động quét lỗi cú pháp CSV/DIMACS, đối chiếu mã ca – môn, phòng máy và nhóm xung đột."
                    : draftHealth.errorCount === 0
                      ? `Cả 3 bảng hợp lệ · ${draftHealth.stats.conflictEdges} cạnh xung đột · Tối đa ${draftHealth.stats.maxSlotSeats} ghế/ca`
                      : `Còn ${draftHealth.errorCount} mục cần bổ sung hoặc chỉnh sửa trước khi xếp lịch`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {stagedReport && (
              <button
                type="button"
                disabled={busy}
                onClick={() => navigate("sources")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  stagedReport.errorCount > 0
                    ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300"
                    : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300",
                )}
              >
                Tệp chờ ({stagedCount}) ·{" "}
                {stagedReport.errorCount > 0
                  ? `${stagedReport.errorCount} lỗi`
                  : "Sẵn sàng"}
              </button>
            )}

            {editors.map((key) => {
              const count = draft[key].length;
              const v = draftHealth.byView[key];
              const firstRow = draftHealth.issues.find(
                (i) => i.view === key,
              )?.row;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (firstRow !== undefined) update({ row: firstRow });
                    navigate(key);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    count === 0
                      ? "border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
                      : v.errors > 0
                        ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300"
                        : v.warnings > 0
                          ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300"
                          : "border-emerald-200/90 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100/80 dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-300",
                  )}
                >
                  <span>{labels[key]}</span>
                  <span className="font-mono font-semibold">
                    {count === 0
                      ? "Trống"
                      : v.errors > 0
                        ? `${v.errors} lỗi`
                        : v.warnings > 0
                          ? `${v.warnings} lưu ý`
                          : "Đạt"}
                  </span>
                </button>
              );
            })}

            <Button
              size="sm"
              variant="soft"
              disabled={busy}
              onClick={() => navigate("audit")}
            >
              <ShieldCheck />
              Mở trạm kiểm tra
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Thao tác nhanh</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {quick.map(({ Icon, title, desc, tone, open }) => (
              <button
                key={title}
                type="button"
                onClick={open}
                disabled={busy}
                className="group flex w-full items-center gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/45 p-3 text-left transition-all duration-150 hover:border-indigo-300/80 hover:bg-white hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 disabled:opacity-45 disabled:pointer-events-none cursor-pointer dark:border-slate-800/90 dark:bg-slate-900/45 dark:hover:border-indigo-500/40 dark:hover:bg-slate-800/60"
              >
                <IconTile tone={tone}>
                  <Icon />
                </IconTile>
                <span className="min-w-0 flex-1">
                  <strong className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {title}
                  </strong>
                  <small className="block text-xs text-slate-500 dark:text-slate-400">
                    {desc}
                  </small>
                </span>
                <ChevronRight className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500" />
              </button>
            ))}
          </CardContent>
        </Card>

        <Recent connected={connected} connecting={connecting} />
      </div>
    </div>
  );
}
