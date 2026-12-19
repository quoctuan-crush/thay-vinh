import {
  ArrowRight,
  CalendarCheck,
  ChevronRight,
  CalendarDays,
  ClockAlert,
  RotateCw,
  DatabaseZap,
} from "lucide-react";
import { navigate } from "../../app/navigate";
import { useHistory } from "../history/useHistory";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  IconTile,
} from "../../components/ui";

export function Recent({
  connected,
  connecting,
}: {
  connected: boolean;
  connecting: boolean;
}) {
  const { data, isPending, isError, open, refetch, busy } =
    useHistory(connected);
  const recent = data?.items.slice(0, 3) ?? [];

  return (
    <Card className="flex flex-col lg:col-span-7">
      <CardHeader>
        <CardTitle>Lịch thi gần đây</CardTitle>
        <Button
          variant="link"
          disabled={busy}
          onClick={() => navigate("history")}
          className="inline-flex items-center gap-1 text-xs font-semibold"
        >
          Xem tất cả
          <ArrowRight className="size-3.5" />
        </Button>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-center">
        {connecting || (connected && isPending) ? (
          <div aria-label="Đang tải lịch thi" className="space-y-2.5">
            {[0, 1, 2].map((n) => (
              <span
                key={n}
                className="block h-15 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70"
              />
            ))}
          </div>
        ) : !connected || isError ? (
          <EmptyState
            icon={
              <IconTile tone="slate">
                <DatabaseZap />
              </IconTile>
            }
            title="Chưa tải được lịch sử"
            description="Bạn vẫn có thể xếp lịch và tải CSV bình thường."
            action={
              connected ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void refetch()}
                >
                  <RotateCw />
                  Thử lại
                </Button>
              ) : undefined
            }
          />
        ) : recent.length ? (
          <div className="space-y-2">
            {recent.map((r) => {
              const date = new Date(r.createdAt);
              const name =
                r.courseCount != null
                  ? r.courseCount +
                    " môn thi · " +
                    (r.slotCount ?? "—") +
                    " ca thi"
                  : "Lịch thi đã lưu";
              const ok = r.status === "COMPLETED" && r.succeeded > 0;
              return (
                <button
                  key={r.id}
                  type="button"
                  disabled={busy || !ok}
                  onClick={() => void open(r.id)}
                  className="group flex w-full items-center gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/45 p-3 text-left transition-all duration-150 hover:border-indigo-300/80 hover:bg-white hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 disabled:opacity-50 disabled:pointer-events-none cursor-pointer dark:border-slate-800/90 dark:bg-slate-900/45 dark:hover:border-indigo-500/40 dark:hover:bg-slate-800/60"
                >
                  <IconTile tone={ok ? "indigo" : "slate"}>
                    {ok ? <CalendarCheck /> : <ClockAlert />}
                  </IconTile>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {name}
                    </strong>
                    <small className="block text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {date.toLocaleDateString("vi-VN")} ·{" "}
                      {date.toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </small>
                  </span>
                  <Badge variant={ok ? "success" : "neutral"}>
                    {ok
                      ? "Đã xếp"
                      : r.status === "CANCELLED"
                        ? "Đã dừng"
                        : "Chưa có lịch"}
                  </Badge>
                  <ChevronRight className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                </button>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={
              <IconTile tone="indigo" size="lg">
                <CalendarDays />
              </IconTile>
            }
            title="Chưa có lịch thi"
            description="Lịch thi sau khi lưu sẽ xuất hiện tại đây để mở lại tức thì."
          />
        )}
      </CardContent>
    </Card>
  );
}
