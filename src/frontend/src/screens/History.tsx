import {
  RotateCw,
  Trash2,
  CalendarDays,
  History as Recent,
} from "lucide-react";
import { useHistory } from "../hooks/useHistory";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  IconTile,
} from "../components/ui";

export function History() {
  const { data, isFetching, isError, refetch, remove, open, armed, arm, busy } =
    useHistory();

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
        <div className="space-y-1">
          <CardTitle>
            <Recent />
            Các đợt xếp lịch
          </CardTitle>
          <CardDescription>
            Chọn một đợt để xem lại lịch thi hoặc tải CSV. Các đợt từ phiên bản
            cũ chỉ cho phép xem.
          </CardDescription>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={isFetching}
          onClick={() => void refetch()}
        >
          <RotateCw className={isFetching ? "animate-spin" : ""} />
          Làm mới
        </Button>
      </CardHeader>

      {isFetching ? (
        <CardContent className="pt-5">
          <div className="space-y-2.5">
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className="h-14 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70"
              />
            ))}
            <span className="sr-only">Đang tải lịch sử…</span>
          </div>
        </CardContent>
      ) : isError ? (
        <CardContent className="pt-5">
          <AlertBanner variant="error">
            Không đọc được lịch sử. Kiểm tra kết nối MongoDB rồi bấm Làm mới.
          </AlertBanner>
        </CardContent>
      ) : !data?.items.length ? (
        <CardContent className="pt-5">
          <EmptyState
            icon={
              <IconTile tone="indigo" size="lg">
                <CalendarDays />
              </IconTile>
            }
            title="Chưa có lịch thi"
            description="Các đợt đã lưu vào MongoDB sẽ xuất hiện ở đây."
          />
        </CardContent>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                {[
                  "Thời gian",
                  "Môn thi",
                  "Ca thi",
                  "Lượt thành công",
                  "Trạng thái",
                  "Thao tác",
                ].map((x) => (
                  <th key={x} className="px-4 py-3 whitespace-nowrap">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
              {data.items.map((r) => (
                <tr
                  key={r.id}
                  className="transition-colors hover:bg-slate-50/75 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-3">
                    <b className="block font-semibold tabular-nums text-slate-900 dark:text-white">
                      {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                    </b>
                    <small className="block text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {new Date(r.createdAt).toLocaleTimeString("vi-VN")}{" "}
                      {r.semesterId}
                    </small>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                    {r.courseCount ?? "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                    {r.slotCount ?? "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {r.succeeded}/{r.runsTotal}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        r.status === "COMPLETED"
                          ? "success"
                          : r.status === "CANCELLED"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {r.status === "COMPLETED"
                        ? "Hoàn tất"
                        : r.status === "CANCELLED"
                          ? "Đã dừng"
                          : "Không có lịch"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="xs"
                        variant="secondary"
                        data-hist-open={r.id}
                        disabled={!r.succeeded || busy}
                        onClick={() => open(r.id)}
                      >
                        Xem lịch
                      </Button>
                      {!r.id.startsWith("legacy:") &&
                        (armed === r.id ? (
                          <>
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => arm("")}
                            >
                              Hủy
                            </Button>
                            <Button
                              size="xs"
                              variant="danger"
                              disabled={busy}
                              data-hist-del-yes={r.id}
                              onClick={() => remove.mutate(r.id)}
                            >
                              Xác nhận xóa
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="iconSm"
                            variant="ghost"
                            data-hist-del-arm={r.id}
                            disabled={busy}
                            aria-label="Xóa đợt"
                            className="text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                            onClick={() => arm(r.id)}
                          >
                            <Trash2 />
                          </Button>
                        ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
