import {
  Upload,
  PenLine,
  FlaskConical,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock,
  Building2,
  History,
  CalendarDays,
  Lightbulb,
} from "lucide-react";
import { useDesk, valid } from "../entities/store";
import { navigate, sample } from "../hooks/useExam";
import type { View } from "../../../shared/contracts";
export function Home() {
  const { draft, busy, batch } = useDesk();
  const ready = batch?.runs.some(valid);
  const next: View = ready
    ? "results"
    : draft.courses.length
      ? "courses"
      : "sources";
  const metrics = [
    {
      icon: BookOpen,
      title: "Môn thi",
      count: draft.courses.length,
      view: "courses",
    },
    { icon: Clock, title: "Ca thi", count: draft.slots.length, view: "slots" },
    {
      icon: Building2,
      title: "Phòng thi",
      count: draft.rooms.length,
      view: "rooms",
    },
  ] as const;
  return (
    <>
      <div className="hero">
        <div className="eyebrow">
          <CalendarDays /> Không gian khảo thí
        </div>
        <h2>
          Xếp lịch thi và
          <br />
          phân phòng tự động
        </h2>
        <button onClick={() => navigate(next)}>
          {ready
            ? "Xem lịch đã xếp"
            : draft.courses.length
              ? "Tiếp tục kỳ thi"
              : "Nhập dữ liệu"}
          <ArrowRight />
        </button>
      </div>
      <div className="metrics">
        {metrics.map(({ icon: Icon, title, count, view }) => (
          <button key={view} onClick={() => navigate(view)}>
            <i>
              <Icon />
            </i>
            <span>
              <b>{count}</b>
              {title}
            </span>
            <ArrowUpRight />
          </button>
        ))}
      </div>
      <div className="columns">
        <article>
          <h2>Chuẩn bị dữ liệu</h2>
          <button className="choice" onClick={() => navigate("sources")}>
            <Upload />
            <span>
              <b>Nhập từ tệp CSV hoặc DIMACS</b>Danh sách đăng ký, ca, phòng và
              ràng buộc
            </span>
            <ArrowRight />
          </button>
          <button className="choice" onClick={() => navigate("courses")}>
            <PenLine />
            <span>
              <b>Nhập trực tiếp</b>Chỉnh môn thi, ca và phòng ngay trên bảng
            </span>
            <ArrowRight />
          </button>
          <button className="choice" onClick={() => navigate("history")}>
            <History />
            <span>
              <b>Mở lịch sử</b>Xem lại kết quả và tải lịch đã lưu
            </span>
            <ArrowRight />
          </button>
        </article>
        <article className="tint">
          <i>
            <FlaskConical />
          </i>
          <h2>Thử với dữ liệu mẫu</h2>
          <p>
            Khám phá cách tách các môn có sinh viên chung và bố trí phòng cho 6
            môn trong 4 ca.
          </p>
          <p className="muted">Dữ liệu mẫu sẽ thay thế bản nháp hiện tại.</p>
          <button disabled={busy} className="primary" onClick={sample}>
            Dùng dữ liệu mẫu
            <ArrowRight />
          </button>
        </article>
      </div>
    </>
  );
}
export function Help() {
  return (
    <div className="columns">
      <article>
        <i>
          <Lightbulb />
        </i>
        <h2>Thử xếp một kỳ thi</h2>
        <ol>
          <li>
            Tải mẫu để xem 6 môn, 4 ca và 3 phòng. Bản nháp hiện tại sẽ được
            thay thế.
          </li>
          <li>
            Kiểm tra bảng, bấm <b>Tiếp tục xếp lịch</b>.
          </li>
          <li>
            Giữ DSATUR và WP với hai seed để so sánh 4 phương án. Trong Nâng
            cao, bạn có thể bật RL để thử giảm điểm phạt.
          </li>
          <li>
            Bấm <b>Bắt đầu xếp lịch tự động</b>. Chọn phương án rồi tải CSV theo
            môn hoặc phòng.
          </li>
        </ol>
        <button className="primary" id="help-try-sample" onClick={sample}>
          <FlaskConical />
          Chạy thử với dữ liệu mẫu
        </button>
      </article>
      <article>
        <h2>Quy tắc nhập liệu</h2>
        <p>
          Mỗi ngày có từ 2 đến 6 ca. Để trống cột ca nếu áp dụng mọi ca. Phân
          tách các mã trong CSV bằng dấu |.
        </p>
        <p>
          Nếu chỉ có sĩ số, hãy điền mã môn xung đột để tránh trùng lịch. Nếu có
          danh sách sinh viên, số mã phải khớp sĩ số.
        </p>
        <h2>Phím tắt</h2>
        {[
          ["Ctrl + O", "Nhập tệp"],
          ["Ctrl + H", "Lịch sử"],
          ["Insert", "Thêm một dòng"],
          ["F4", "Danh sách sinh viên"],
          ["Ctrl + Enter", "Thực hiện thao tác chính"],
          ["Esc", "Đóng công cụ hoặc dừng giải"],
          ["F1", "Hướng dẫn"],
        ].map(([key, label]) => (
          <p className="between" key={key}>
            {label}
            <kbd>{key}</kbd>
          </p>
        ))}
      </article>
    </div>
  );
}
