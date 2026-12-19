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
  ModalDialog,
  IconTile,
} from "../components/ui";

export function History({ dbName }: { dbName?: string }) {
  const {
    data,
    isFetching,
    isError,
    refetch,
    remove,
    open,
    inspect,
    details,
    closeDetails,
    armed,
    arm,
    busy,
  } = useHistory();

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
        <div className="space-y-1">
          <CardTitle>
            <Recent />
            Các đợt xếp lịch
          </CardTitle>
          <CardDescription>
            Chọn một đợt để xem dữ liệu đầu vào, kết quả từng lượt hoặc xuất
            lịch CSV.
            {dbName && (
              <span className="ml-2 font-mono text-xs">MongoDB · {dbName}</span>
            )}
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
                      {new Date(r.createdAt).toLocaleTimeString("vi-VN")}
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
                        variant="ghost"
                        disabled={busy}
                        onClick={() => void inspect(r.id)}
                      >
                        Dữ liệu
                      </Button>
                      <Button
                        size="xs"
                        variant="secondary"
                        data-hist-open={r.id}
                        disabled={!r.succeeded || busy}
                        onClick={() => open(r.id)}
                      >
                        Xem lịch
                      </Button>
                      {armed === r.id ? (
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
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {details && (
        <ModalDialog title="Dữ liệu đợt thi" close={closeDetails}>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide">
              Mã đợt
            </p>
            <code className="block select-all break-all text-slate-900 dark:text-white">
              {details.id}
            </code>
          </div>
          <div className="space-y-1 rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
            <p>
              {details.batch.catalog.courses.length} môn ·{" "}
              {details.batch.catalog.slots.length} ca ·{" "}
              {details.batch.catalog.rooms.length} phòng ·{" "}
              {details.batch.catalog.enrollments.length} lượt đăng ký
            </p>
            <p>
              Deep RL {details.batch.config.enableRl ? "đã bật" : "đã tắt"} ·
              Trọng số {details.batch.config.weights.join(", ")}
            </p>
          </div>
          <details>
            <summary className="cursor-pointer font-semibold">
              Môn thi và sĩ số
            </summary>
            <ul className="mt-2 space-y-1">
              {details.batch.catalog.courses.map((c) => (
                <li key={c.courseId}>
                  {c.courseId} · {c.name} · {c.enrolled ?? "—"} sinh viên
                </li>
              ))}
            </ul>
          </details>
          <details>
            <summary className="cursor-pointer font-semibold">
              Ca thi và phòng
            </summary>
            <ul className="mt-2 space-y-1">
              {details.batch.catalog.slots.map((slot) => (
                <li key={slot.slotId}>
                  {slot.slotId} · {slot.date.split("-").reverse().join("/")} ·{" "}
                  {slot.time}
                </li>
              ))}
            </ul>
            <ul className="mt-2 space-y-1">
              {details.batch.catalog.rooms.map((room) => (
                <li key={room.roomId}>
                  {room.roomId} · {room.building} · {room.capacity} chỗ
                </li>
              ))}
            </ul>
          </details>
          <div>
            <h3 className="mb-2 font-semibold">Kết quả từng lượt</h3>
            {details.batch.runs.length ? (
              <table className="w-full text-left text-xs tabular-nums">
                <thead>
                  <tr>
                    <th className="pb-2">Thuật toán</th>
                    <th>Seed</th>
                    <th>Số ca</th>
                    <th>Điểm gốc → cuối</th>
                  </tr>
                </thead>
                <tbody>
                  {details.batch.runs.map((r) => (
                    <tr
                      key={r.algorithm + ":" + r.seed}
                      className="border-t border-slate-200 dark:border-slate-700"
                    >
                      <td className="py-2 font-medium">{r.algorithm}</td>
                      <td>{r.seed}</td>
                      <td>{r.slotsUsed ?? "—"}</td>
                      <td>
                        {r.status === "SUCCEEDED"
                          ? (r.baselinePenalty ?? "—") +
                            " → " +
                            (r.finalPenalty ?? "—")
                          : r.status === "TIMEOUT"
                            ? "Hết giờ"
                            : r.status === "SKIPPED"
                              ? "Bỏ qua"
                              : "Thất bại"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>Đợt đã dừng, chưa có kết quả.</p>
            )}
          </div>
        </ModalDialog>
      )}
    </Card>
  );
}
