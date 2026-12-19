import {
  FileCheck2,
  X,
  ArrowRight,
  UploadCloud,
  ShieldCheck,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { navigate } from "../../app/navigate";
import { type FileSlotIndex } from "../validation/diagnostics";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  IconTile,
  cn,
} from "../../components/ui";
import { Templates } from "./Templates";
import { names, formatHints, formatIcons, tones } from "./ImportPage.config";
import { IssueList } from "./IssueList";
import { FileEditor } from "./FileEditor";
import { useFileReview } from "./useFileReview";

export function Sources() {
  const {
    setDragging,
    load,
    dragging,
    hasFiles,
    report,
    busy,
    apply,
    uploads,
    jumpToIssue,
    change,
    issueList,
    fileEditor,
  } = useFileReview();
  return (
    <Card
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        load(e.dataTransfer.files);
      }}
      className={cn(
        "transition-all duration-150",
        dragging &&
          "ring-2 ring-indigo-500 border-indigo-400 bg-indigo-50/20 dark:bg-indigo-950/20",
      )}
    >
      <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
        <div className="space-y-1">
          <CardTitle>
            <UploadCloud />
            Chọn hoặc kéo thả tệp vào đây
          </CardTitle>
          <CardDescription>
            Chọn một hoặc nhiều tệp (tối đa 15 MB mỗi tệp). Hệ thống tự động
            nhận diện loại bảng và rà soát sai sót từng dòng trước khi nhập.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {hasFiles &&
            (report.errorCount > 0 ? (
              <Badge variant="rose" className="py-1">
                <ShieldAlert className="size-3.5" />
                {report.errorCount} lỗi cần sửa
              </Badge>
            ) : report.warningCount > 0 ? (
              <Badge variant="warning" className="py-1">
                <TriangleAlert className="size-3.5" />
                {report.warningCount} lưu ý
              </Badge>
            ) : (
              <Badge variant="success" className="py-1">
                <ShieldCheck className="size-3.5" />
                Dữ liệu tệp hợp lệ
              </Badge>
            ))}
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() => navigate("audit")}
          >
            <ShieldCheck />
            Trạm kiểm tra dữ liệu
          </Button>
          <Button
            variant="primary"
            disabled={busy || !hasFiles}
            onClick={apply}
          >
            Nhập vào bảng
            <ArrowRight />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {names.map((title, i) => {
            const Icon = formatIcons[i];
            const loaded = uploads[i];
            const summary = report.summaries[i];
            const hasErr = (summary?.errorCount ?? 0) > 0;
            const hasWarn = !hasErr && (summary?.warningCount ?? 0) > 0;
            const kb = loaded
              ? Math.max(0.1, loaded.text.length / 1024).toFixed(1)
              : null;

            return (
              <div
                key={title}
                className={cn(
                  "group relative flex flex-col justify-between rounded-2xl border p-4 transition-all duration-150",
                  !loaded
                    ? "border-dashed border-slate-300/90 bg-slate-50/50 hover:border-indigo-400 hover:bg-indigo-50/25 dark:border-slate-700/90 dark:bg-slate-900/40 dark:hover:border-indigo-400/60 dark:hover:bg-indigo-500/10"
                    : hasErr
                      ? "border-rose-300/95 bg-rose-50/35 shadow-2xs dark:border-rose-500/45 dark:bg-rose-500/10"
                      : hasWarn
                        ? "border-amber-300/95 bg-amber-50/35 shadow-2xs dark:border-amber-500/45 dark:bg-amber-500/10"
                        : "border-emerald-300/90 bg-emerald-50/35 shadow-2xs dark:border-emerald-500/40 dark:bg-emerald-500/10",
                )}
              >
                <label className="flex flex-1 cursor-pointer flex-col items-start gap-3">
                  <div className="flex w-full items-center justify-between gap-2">
                    <IconTile
                      tone={
                        !loaded
                          ? tones[i]
                          : hasErr
                            ? "rose"
                            : hasWarn
                              ? "amber"
                              : "emerald"
                      }
                    >
                      {loaded ? (
                        hasErr ? (
                          <ShieldAlert />
                        ) : hasWarn ? (
                          <TriangleAlert />
                        ) : (
                          <FileCheck2 />
                        )
                      ) : (
                        <Icon />
                      )}
                    </IconTile>
                    {loaded && summary && (
                      <Badge
                        variant={
                          hasErr ? "rose" : hasWarn ? "warning" : "success"
                        }
                      >
                        {hasErr
                          ? `${summary.errorCount} lỗi`
                          : hasWarn
                            ? `${summary.warningCount} lưu ý`
                            : `${summary.rowCount} ${i === 3 ? "cạnh" : "dòng"}`}
                      </Badge>
                    )}
                  </div>
                  <div className="min-w-0 w-full space-y-0.5">
                    <b className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {title}
                    </b>
                    <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                      {loaded ? `${loaded.name} · ${kb} KB` : formatHints[i]}
                    </span>
                  </div>
                  <input
                    aria-label={title}
                    type="file"
                    disabled={busy}
                    accept=".csv,.col,.dim,.dimacs,.edge,.txt"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      load(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>

                {loaded && (
                  <div
                    className={cn(
                      "mt-3.5 flex items-center gap-1.5 border-t pt-3",
                      hasErr
                        ? "border-rose-200/75 dark:border-rose-500/25"
                        : hasWarn
                          ? "border-amber-200/75 dark:border-amber-500/25"
                          : "border-emerald-200/70 dark:border-emerald-500/20",
                    )}
                  >
                    <Button
                      size="xs"
                      variant="secondary"
                      className="flex-1"
                      onClick={() =>
                        jumpToIssue(
                          i as FileSlotIndex,
                          summary?.issues[0]?.line,
                          "preview",
                        )
                      }
                    >
                      Xem bảng
                    </Button>
                    <Button
                      size="xs"
                      variant={hasErr ? "dangerSoft" : "secondary"}
                      className="flex-1"
                      onClick={() =>
                        jumpToIssue(
                          i as FileSlotIndex,
                          summary?.issues[0]?.line,
                          "code",
                        )
                      }
                    >
                      Xem và sửa
                    </Button>
                    <Button
                      size="iconSm"
                      variant="ghost"
                      aria-label={"Bỏ " + title}
                      disabled={busy}
                      onClick={() => change(i)}
                    >
                      <X />
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <IssueList {...issueList} />

        <FileEditor {...fileEditor} />

        <div className="space-y-3 border-t border-slate-200/80 pt-5 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tải tệp mẫu chuẩn
            </h3>
            <span className="text-xs text-slate-400 dark:text-slate-500">
              Mã hóa UTF-8 BOM · Mở trực tiếp bằng Excel
            </span>
          </div>
          <Templates />
        </div>
      </CardContent>
    </Card>
  );
}
