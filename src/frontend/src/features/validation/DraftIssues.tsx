import { ShieldCheck, ArrowRight, LocateFixed } from "lucide-react";
import { labels } from "../../app/navigation";
import { review } from "../../app/navigate";
import {
  Badge,
  Button,
  CardContent,
  EmptyState,
  IconTile,
  cn,
} from "../../components/ui";
import type { useValidation } from "./useValidation";

type Props = ReturnType<typeof useValidation>["draftIssues"];
export function DraftIssues({
  filteredDraftIssues,
  draftHealth,
  jumpToDraftIssue,
}: Props) {
  return (
    <CardContent className="pt-5">
      {filteredDraftIssues.length === 0 ? (
        <EmptyState
          icon={
            <IconTile tone="emerald" size="lg">
              <ShieldCheck />
            </IconTile>
          }
          title="Không có sai sót nào trong khu vực này"
          description="Tất cả mã định danh, ngày giờ, sĩ số, phòng máy và ràng buộc xung đột đều hợp lệ."
          action={
            draftHealth.errorCount === 0 ? (
              <Button variant="primary" size="sm" onClick={review}>
                Tiếp tục xếp lịch
                <ArrowRight />
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredDraftIssues.map((iss) => (
            <div
              key={iss.id}
              className={cn(
                "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition-colors",
                iss.severity === "error"
                  ? "border-rose-200/85 bg-rose-50/35 dark:border-rose-500/30 dark:bg-rose-500/8"
                  : "border-amber-200/85 bg-amber-50/35 dark:border-amber-500/30 dark:bg-amber-500/8",
              )}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={iss.severity === "error" ? "rose" : "warning"}
                  >
                    {iss.severity === "error" ? "Lỗi chặn" : "Lưu ý"}
                  </Badge>
                  <Badge variant="neutral">{labels[iss.view]}</Badge>
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    {iss.title}
                  </strong>
                </div>
                <p className="text-[13px] text-slate-600 dark:text-slate-300">
                  {iss.message}
                </p>
              </div>
              <Button
                size="sm"
                variant={iss.severity === "error" ? "dangerSoft" : "secondary"}
                onClick={() => jumpToDraftIssue(iss)}
              >
                <LocateFixed />
                {iss.row !== undefined
                  ? `Mở ${labels[iss.view]} · Dòng ${iss.row + 1}`
                  : `Mở ${labels[iss.view]}`}
              </Button>
            </div>
          ))}
        </div>
      )}
    </CardContent>
  );
}
