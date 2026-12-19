import { FlaskConical, CalendarDays, CircleHelp, Keyboard } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  IconTile,
  Kbd,
} from "../../components/ui";

export function Help({ onSample }: { onSample: () => void }) {
  const steps = [
    {
      title: "Nạp dữ liệu mẫu hoặc tệp CSV",
      body: "Bắt đầu với 6 môn, 4 ca, 3 phòng mẫu hoặc kéo thả tệp để hệ thống tự động rà soát lỗi từng dòng.",
    },
    {
      title: "Kiểm tra chéo các bảng",
      body: (
        <>
          Các ô sai định dạng hoặc thiếu sức chứa sẽ được tô màu kèm gợi ý. Hoàn
          tất rồi bấm <b>Tiếp tục xếp lịch</b>.
        </>
      ),
    },
    {
      title: "Chọn thuật toán & Deep RL",
      body: "DSATUR và WP với hai seed tạo 4 lượt chạy. Mở Nâng cao để bật tinh chỉnh Double DQN.",
    },
    {
      title: "Xem lịch trực quan & xuất CSV",
      body: (
        <>
          Bấm <b>Bắt đầu xếp lịch tự động</b>, xem lịch dạng bảng hoặc lưới theo
          ngày rồi xuất CSV.
        </>
      ),
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <Card className="lg:col-span-7 flex flex-col justify-between">
        <div>
          <div className="border-b border-slate-200/80 bg-gradient-to-r from-indigo-50/70 via-white to-sky-50/50 px-6 py-5 rounded-t-2xl dark:border-slate-800 dark:from-indigo-950/30 dark:via-[#111726] dark:to-sky-950/20">
            <div className="flex items-center gap-3">
              <IconTile tone="indigo" size="lg">
                <CalendarDays />
              </IconTile>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Thử xếp một kỳ thi
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Quy trình 4 bước từ kiểm định dữ liệu đến tệp CSV phân phòng
                </p>
              </div>
            </div>
          </div>

          <ol className="space-y-4 px-6 py-5">
            {steps.map((s, idx) => (
              <li key={s.title} className="flex items-start gap-3.5">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-bold tabular-nums text-indigo-700 ring-1 ring-inset ring-indigo-600/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/30">
                  {idx + 1}
                </span>
                <div className="space-y-0.5 text-sm">
                  <strong className="block font-semibold text-slate-900 dark:text-slate-100">
                    {s.title}
                  </strong>
                  <p className="text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {s.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="border-t border-slate-200/80 px-6 py-4 dark:border-slate-800">
          <Button
            variant="primary"
            size="lg"
            id="help-try-sample"
            onClick={onSample}
          >
            <FlaskConical />
            Chạy thử với dữ liệu mẫu
          </Button>
        </div>
      </Card>

      <div className="space-y-5 lg:col-span-5">
        <Card>
          <CardHeader>
            <CardTitle>
              <CircleHelp />
              Quy tắc nhập liệu
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            <p>
              Mỗi ngày có từ 2 đến 6 ca. Để trống cột ca nếu áp dụng mọi ca.
              Dùng dấu{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
                |
              </code>{" "}
              để phân tách các mã trong CSV.
            </p>
            <p>
              Nếu chỉ có sĩ số, hãy điền mã môn xung đột. Nếu có danh sách sinh
              viên, số mã phải khớp với sĩ số.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <Keyboard />
              Phím tắt
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
            {[
              ["Ctrl + O", "Nhập tệp"],
              ["Ctrl + H", "Lịch sử"],
              ["Insert", "Thêm một dòng"],
              ["F4", "Danh sách sinh viên"],
              ["Ctrl + Enter", "Thực hiện thao tác chính"],
              ["Esc", "Đóng công cụ hoặc dừng giải"],
              ["F1", "Hướng dẫn"],
            ].map(([key, label]) => (
              <div
                className="flex items-center justify-between py-2 first:pt-0 last:pb-0 text-[13.5px]"
                key={key}
              >
                <span className="text-slate-600 dark:text-slate-300">
                  {label}
                </span>
                <Kbd>{key}</Kbd>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
