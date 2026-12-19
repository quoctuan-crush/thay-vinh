import { splitCodes } from "../../utils/format";
import { countSeats } from "./counts";
import { useDesk } from "../../store/exam.store";
import { Badge, InsetPanel } from "../../components/ui";

export function Enrollments() {
  const courses = useDesk((s) => s.draft.courses);
  const total = courses.reduce((n, c) => n + countSeats(c), 0);
  const ids = new Set(courses.flatMap((c) => splitCodes(c.studentIds)));
  return (
    <div className="space-y-4">
      <p className="text-[13.5px] text-slate-500 dark:text-slate-400">
        Mỗi lần một sinh viên đăng ký một môn được tính là một lượt dự thi.
      </p>
      <InsetPanel className="flex flex-wrap items-center justify-between gap-2 py-3">
        <strong className="text-base font-semibold tabular-nums text-slate-900 dark:text-white">
          {total.toLocaleString("vi-VN")} lượt dự thi
        </strong>
        {ids.size > 0 && (
          <Badge variant="indigo">
            {ids.size.toLocaleString("vi-VN")} mã sinh viên
          </Badge>
        )}
      </InsetPanel>
      {courses.length ? (
        <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200/85 dark:border-slate-800">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-slate-50/95 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-900/95 dark:text-slate-400">
              <tr>
                <th className="border-b border-slate-200/80 px-4 py-2.5 dark:border-slate-800">
                  Môn thi
                </th>
                <th className="border-b border-slate-200/80 px-4 py-2.5 text-right dark:border-slate-800">
                  Sĩ số
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
              {courses.map((c, i) => (
                <tr
                  key={i}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                    {c.name || c.courseId || "Môn " + (i + 1)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                    {countSeats(c)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Nhập danh sách môn thi để xem sĩ số từng môn.
        </p>
      )}
    </div>
  );
}
