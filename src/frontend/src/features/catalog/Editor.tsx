import { ArrowRight, Table2, X, ShieldAlert } from "lucide-react";
import { edit } from "../../store/exam.store";
import { splitCodes } from "../../utils/format";
import { labels } from "../../app/navigation";
import { navigate } from "../../app/navigate";
import { Planner } from "./Planner";
import {
  Button,
  Card,
  EmptyState,
  IconTile,
  Input,
  InsetPanel,
  SearchInput,
  Textarea,
  cn,
} from "../../components/ui";
import { EditorToolbar } from "./EditorToolbar";
import { EditorIssues } from "./EditorIssues";
import { EditorTable } from "./EditorTable";
import { useEditor } from "./useEditor";

export function Editor(props: Parameters<typeof useEditor>[0]) {
  const {
    tab,
    draft,
    tools,
    busy,
    toggle,
    filter,
    setFilter,
    setPage,
    tabRowIssuesCount,
    onlyIssues,
    setOnlyIssues,
    course,
    index,
    replace,
    filtered,
    start,
    last,
    editorToolbar,
    editorIssues,
    editorTable,
  } = useEditor(props);
  return (
    <Card className="overflow-hidden">
      <EditorToolbar {...editorToolbar} />

      <EditorIssues {...editorIssues} />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/75 bg-slate-50/55 px-5 py-3 text-xs text-slate-500 dark:border-slate-800/80 dark:bg-slate-900/35 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            placeholder="Tìm trong bảng…"
            aria-label="Tìm trong bảng"
            value={filter}
            wrapperClassName="w-60 sm:w-64"
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(0);
            }}
          />
          {tabRowIssuesCount > 0 && (
            <button
              type="button"
              aria-pressed={onlyIssues}
              onClick={() => {
                setOnlyIssues(!onlyIssues);
                setPage(0);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                onlyIssues
                  ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/45 dark:bg-rose-500/15 dark:text-rose-200"
                  : "border-slate-200/90 bg-white text-slate-600 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700/85 dark:bg-slate-900 dark:text-slate-300",
              )}
            >
              <ShieldAlert className="size-3.5" />
              Chỉ dòng cần sửa ({tabRowIssuesCount})
            </button>
          )}
          {tab === "rooms" && (
            <label className="inline-flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
              <span>Giám thị / phòng</span>
              <Input
                disabled={busy}
                className="w-20 h-8 text-center font-mono"
                type="number"
                min={1}
                value={draft.invigilatorsPerRoom}
                onChange={(e) => edit({ invigilatorsPerRoom: +e.target.value })}
              />
            </label>
          )}
        </div>
        <span>
          {tab === "slots"
            ? "dd/mm/yyyy · Từ 2 đến 6 ca mỗi ngày"
            : "Để trống cột ca để dùng mọi ca. Tách các mã bằng dấu phẩy."}
        </span>
      </div>

      <fieldset disabled={busy} className="m-0 min-w-0 border-0 p-0">
        {tools && tab === "slots" && (
          <div className="border-b border-slate-200/75 px-5 py-4 dark:border-slate-800">
            <Planner close={() => toggle(false)} />
          </div>
        )}

        {tools && course && tab === "courses" && (
          <div className="border-b border-slate-200/75 px-5 py-4 dark:border-slate-800">
            <InsetPanel className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Danh sách sinh viên ·{" "}
                  <span className="text-indigo-600 dark:text-indigo-400">
                    {course.name || "Dòng " + (index + 1)}
                  </span>
                </h3>
                <Button
                  variant="ghost"
                  size="iconSm"
                  aria-label="Đóng danh sách sinh viên"
                  onClick={() => toggle(false)}
                >
                  <X />
                </Button>
              </div>
              <Textarea
                rows={3}
                aria-label="Mã sinh viên"
                className="font-mono text-xs"
                value={course.studentIds}
                onChange={(e) => replace(index, { studentIds: e.target.value })}
              />
              <div className="flex justify-end">
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() =>
                    replace(index, {
                      enrolled: String(splitCodes(course.studentIds).length),
                    })
                  }
                >
                  Đặt sĩ số theo {splitCodes(course.studentIds).length} mã
                </Button>
              </div>
            </InsetPanel>
          </div>
        )}

        <EditorTable {...editorTable} />
      </fieldset>

      {!filtered.length && (
        <div className="p-5">
          <EmptyState
            icon={
              <IconTile tone="indigo" size="lg">
                <Table2 />
              </IconTile>
            }
            title={
              filter || onlyIssues
                ? "Không có kết quả"
                : "Chưa có " + labels[tab].toLowerCase()
            }
            description={
              onlyIssues
                ? "Bảng này không còn dòng dữ liệu nào bị lỗi."
                : filter
                  ? "Không tìm thấy dòng phù hợp với từ khóa."
                  : "Bấm Thêm dòng hoặc phím Insert để bắt đầu nhập dữ liệu."
            }
            action={
              onlyIssues ? (
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => setOnlyIssues(false)}
                >
                  Hiện toàn bộ dòng
                </Button>
              ) : undefined
            }
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50/50 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/35 dark:text-slate-400">
        <span className="font-medium tabular-nums">
          {filtered.length} dòng
          {tabRowIssuesCount > 0
            ? ` · ${tabRowIssuesCount} dòng cần kiểm tra`
            : ""}
        </span>
        {last > 0 && (
          <div className="flex items-center gap-2 tabular-nums">
            <Button
              size="xs"
              variant="secondary"
              disabled={!start}
              onClick={() => setPage(start / 50 - 1)}
            >
              Trước
            </Button>
            <span className="font-medium">
              {start / 50 + 1}/{last + 1}
            </span>
            <Button
              size="xs"
              variant="secondary"
              disabled={start / 50 === last}
              onClick={() => setPage(start / 50 + 1)}
            >
              Sau
            </Button>
          </div>
        )}
        <Button
          size="sm"
          variant={tab === "rooms" ? "soft" : "secondary"}
          onClick={() =>
            navigate(
              tab === "courses" ? "slots" : tab === "slots" ? "rooms" : "audit",
            )
          }
        >
          {tab === "courses"
            ? "Kiểm tra ca thi"
            : tab === "slots"
              ? "Kiểm tra phòng thi"
              : "Kiểm tra dữ liệu"}
          <ArrowRight />
        </Button>
      </div>
    </Card>
  );
}
