import { Download, FileSpreadsheet } from "lucide-react";
import { templates } from "../../app/navigation";
import { download } from "../../utils/format";
import { IconTile } from "../../components/ui";

export function Templates() {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
      {templates.map(([title, header]) => {
        const cols = header.split(",").length;
        return (
          <button
            key={title}
            type="button"
            onClick={() =>
              download(
                new Blob(["\uFEFF" + header + "\r\n"], { type: "text/csv" }),
                title + ".csv",
              )
            }
            className="group flex items-center gap-3 rounded-xl border border-slate-200/85 bg-white p-3 text-left shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 cursor-pointer dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-indigo-500/45"
          >
            <IconTile tone="indigo" size="sm">
              <FileSpreadsheet />
            </IconTile>
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </strong>
              <small className="block truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {cols} cột chuẩn UTF-8
              </small>
            </span>
            <Download className="size-4 shrink-0 text-slate-400 transition-colors group-hover:text-indigo-600 dark:group-hover:text-indigo-400" />
          </button>
        );
      })}
    </div>
  );
}
