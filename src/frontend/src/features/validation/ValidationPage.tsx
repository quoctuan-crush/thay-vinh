import { ShieldCheck, FileSpreadsheet } from "lucide-react";
import { Badge, Button, Card, CardHeader, cn } from "../../components/ui";
import { HealthOverview } from "./HealthOverview";
import { DraftIssues } from "./DraftIssues";
import { FileIssues } from "./FileIssues";
import { useValidation } from "./useValidation";

export function Audit() {
  const {
    stagedCount,
    fileReport,
    draftHealth,
    section,
    setSection,
    tableFilter,
    setTableFilter,
    healthOverview,
    draftIssues,
    fileIssues,
  } = useValidation();
  return (
    <div className="space-y-5">
      <HealthOverview {...healthOverview} />

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div
            role="tablist"
            aria-label="Khu vực kiểm tra dữ liệu"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/85 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900/85"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === "tables"}
              onClick={() => setSection("tables")}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all cursor-pointer",
                section === "tables"
                  ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400",
              )}
            >
              <ShieldCheck className="size-3.5" />
              Kiểm định 3 bảng dữ liệu
              <Badge
                variant={
                  draftHealth.errorCount > 0
                    ? "rose"
                    : draftHealth.warningCount > 0
                      ? "warning"
                      : "success"
                }
              >
                {draftHealth.issues.length}
              </Badge>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === "files"}
              onClick={() => setSection("files")}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all cursor-pointer",
                section === "files"
                  ? "bg-white text-indigo-700 shadow-2xs dark:bg-slate-800 dark:text-indigo-300"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400",
              )}
            >
              <FileSpreadsheet className="size-3.5" />
              Rà soát & Xem trước tệp ({stagedCount})
              {fileReport && fileReport.errorCount > 0 && (
                <Badge variant="rose">{fileReport.errorCount} lỗi</Badge>
              )}
            </button>
          </div>

          {section === "tables" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", `Tất cả (${draftHealth.issues.length})`],
                  [
                    "courses",
                    `Môn thi (${draftHealth.byView.courses.errors + draftHealth.byView.courses.warnings})`,
                  ],
                  [
                    "slots",
                    `Ca thi (${draftHealth.byView.slots.errors + draftHealth.byView.slots.warnings})`,
                  ],
                  [
                    "rooms",
                    `Phòng thi (${draftHealth.byView.rooms.errors + draftHealth.byView.rooms.warnings})`,
                  ],
                ] as const
              ).map(([key, label]) => (
                <Button
                  key={key}
                  size="xs"
                  variant={tableFilter === key ? "soft" : "secondary"}
                  onClick={() => setTableFilter(key)}
                >
                  {label}
                </Button>
              ))}
            </div>
          )}
        </CardHeader>

        {section === "tables" ? (
          <DraftIssues {...draftIssues} />
        ) : (
          <FileIssues {...fileIssues} />
        )}
      </Card>
    </div>
  );
}
