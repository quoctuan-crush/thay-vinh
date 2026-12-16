import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { RotateCw, Trash2 } from "lucide-react";
import { api } from "../services/api";
import { action, report } from "../hooks/useExam";
import { update, valid, useDesk } from "../entities/store";
export function History() {
  const client = useQueryClient();
  const { busy } = useDesk();
  const [armed, arm] = useState("");
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["history"],
    queryFn: api.history,
    gcTime: 0,
  });
  const remove = useMutation({
    mutationFn: api.remove,
    onSuccess: async () => {
      arm("");
      await client.invalidateQueries({ queryKey: ["history"] });
    },
    onError: report,
  });
  const open = (id: string) =>
    action(async () => {
      const batch = await api.load(id);
      if (!batch.runs.some(valid))
        throw Error("Đợt này chưa có lịch hợp lệ để xem.");
      update({
        batch,
        historyId: id,
        view: "results",
        selected: 0,
        message: "Đang xem lịch đã lưu. Bản nháp được giữ riêng.",
      });
    });
  return (
    <article>
      <div className="between">
        <h2>Các đợt xếp lịch</h2>
        <button disabled={isFetching} onClick={() => void refetch()}>
          <RotateCw />
          Làm mới
        </button>
      </div>
      <p>
        Chọn một đợt để xem lại phương án và tải CSV. Các đợt cũ có tiền tố
        legacy chỉ được xem.
      </p>
      {isFetching ? (
        <div className="empty">Đang tải lịch sử…</div>
      ) : isError ? (
        <div role="alert">
          Không đọc được lịch sử. Kiểm tra kết nối MongoDB rồi bấm Làm mới.
        </div>
      ) : !data?.items.length ? (
        <div className="empty">Chưa có đợt xếp lịch nào được lưu.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {[
                  "Thời gian",
                  "Môn thi",
                  "Ca thi",
                  "Lượt thành công",
                  "Trạng thái",
                  "Thao tác",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r.id}>
                  <td>
                    {new Date(r.createdAt).toLocaleString("vi-VN")}{" "}
                    {r.semesterId}
                  </td>
                  <td>{r.courseCount ?? "—"}</td>
                  <td>{r.slotCount ?? "—"}</td>
                  <td>
                    {r.succeeded}/{r.runsTotal}
                  </td>
                  <td>
                    {r.status === "COMPLETED"
                      ? "Hoàn tất"
                      : r.status === "CANCELLED"
                        ? "Đã dừng"
                        : "Không có lịch"}
                  </td>
                  <td>
                    <div className="actions">
                      <button
                        data-hist-open={r.id}
                        disabled={!r.succeeded || busy}
                        onClick={() => open(r.id)}
                      >
                        Xem lịch
                      </button>
                      {!r.id.startsWith("legacy:") &&
                        (armed === r.id ? (
                          <>
                            <button onClick={() => arm("")}>Hủy</button>
                            <button
                              className="danger"
                              disabled={remove.isPending}
                              data-hist-del-yes={r.id}
                              onClick={() => remove.mutate(r.id)}
                            >
                              Xác nhận xóa
                            </button>
                          </>
                        ) : (
                          <button
                            data-hist-del-arm={r.id}
                            aria-label="Xóa đợt"
                            onClick={() => arm(r.id)}
                          >
                            <Trash2 />
                          </button>
                        ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}
