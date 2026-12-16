import { useState } from "react";
import {
  LayoutGrid,
  Upload,
  BookOpen,
  Clock,
  Building2,
  CalendarClock,
  CalendarCheck2,
  ChartNoAxesColumn,
  History as Past,
  CircleHelp,
  PanelLeft,
  Download,
  Plus,
  ArrowRight,
  Play,
  Database,
  RotateCw,
  X,
  CircleAlert,
  Check,
  Square,
} from "lucide-react";
import { useDesk, reset, valid, update } from "../entities/store";
import { labels, editors } from "../types/catalog";
import { navigate, review, useExam, report } from "../hooks/useExam";
import { api } from "../services/api";
import type { View } from "../../../shared/contracts";
import { Home, Help } from "../screens/Home";
import { Sources } from "../screens/Sources";
import { Editor } from "../screens/Editor";
import { Review } from "../screens/Review";
import { Results, Compare } from "../screens/Results";
import { History } from "../screens/History";

const icons = {
  home: LayoutGrid,
  sources: Upload,
  courses: BookOpen,
  slots: Clock,
  rooms: Building2,
  review: CalendarClock,
  results: CalendarCheck2,
  compare: ChartNoAxesColumn,
  history: Past,
  help: CircleHelp,
};
export function Layout() {
  const {
    view,
    draft,
    error,
    message,
    pending,
    busy,
    batch,
    selected,
    progress,
  } = useDesk();
  const { init, run, retry } = useExam();
  const [small, collapse] = useState(false);
  const [confirm, ask] = useState(false);
  const active = batch?.runs.filter(valid)[selected];
  const step =
    view === "review" ? 2 : ["results", "compare"].includes(view) ? 3 : 1;
  const editing = editors.some((x) => x === view);
  function nav(key: View) {
    const Icon = icons[key];
    const i = editors.findIndex((x) => x === key);
    return (
      <button
        key={key}
        data-nav={key}
        title={labels[key]}
        disabled={busy}
        onClick={() => {
          ask(false);
          navigate(key);
        }}
        aria-current={key === view ? "page" : undefined}
      >
        <Icon />
        <span>
          {i >= 0 ? i + 1 + ". " : ""}
          {labels[key]}
        </span>
        {i >= 0 && <b>{draft[editors[i]].length}</b>}
      </button>
    );
  }
  function screen() {
    switch (view) {
      case "home":
        return <Home />;
      case "help":
        return <Help />;
      case "sources":
        return <Sources />;
      case "courses":
      case "slots":
      case "rooms":
        return <Editor key={view} tab={view} />;
      case "review":
        return (
          <Review ready={!!init.data?.rlReady} version={init.data?.rlVersion} />
        );
      case "results":
        return batch && active ? (
          <Results batch={batch} run={active} />
        ) : (
          <Home />
        );
      case "compare":
        return batch ? <Compare batch={batch} /> : <Home />;
      case "history":
        return <History />;
    }
  }
  return (
    <div className={"shell" + (small ? " small" : "")}>
      <aside>
        <button className="brand" onClick={() => navigate("home")}>
          <img alt="" src="/assets/mark.png" />
          <span>ExamDesk</span>
        </button>
        <nav>
          {nav("home")}
          {nav("sources")}
          <hr />
          {editors.map(nav)}
          {nav("review")}
          {active && (
            <>
              {nav("results")}
              {nav("compare")}
            </>
          )}
          <div className="spacer" />
          <hr />
          {nav("history")}
          {nav("help")}
        </nav>
        <button
          className="quiet"
          title="Đổi độ rộng thanh bên"
          onClick={() => collapse(!small)}
        >
          <PanelLeft />
          <span>Thu gọn</span>
        </button>
      </aside>
      <main>
        <header>
          <div>
            <h1>{labels[view]}</h1>
            {view !== "home" && view !== "help" && view !== "history" && (
              <div className="steps">
                {["Nhập dữ liệu", "Kiểm tra & xếp lịch", "Xem & xuất lịch"].map(
                  (x, i) => (
                    <span key={x} className={i < step ? "on" : ""}>
                      <i>{i + 1 < step ? <Check size={12} /> : i + 1}</i>
                      {x}
                    </span>
                  ),
                )}
              </div>
            )}
          </div>
          <div className="actions" id="topbar-actions">
            {confirm ? (
              <>
                <button onClick={() => ask(false)}>Giữ bản nháp</button>
                <button
                  className="danger"
                  onClick={() => {
                    reset();
                    ask(false);
                  }}
                >
                  Xóa nháp, tạo kỳ mới
                </button>
              </>
            ) : (
              <button
                disabled={busy}
                onClick={() =>
                  draft.courses.length ||
                  draft.rooms.length ||
                  draft.slots.length !== 2
                    ? ask(true)
                    : reset()
                }
              >
                <Plus />
                Kỳ thi mới
              </button>
            )}
            {editing && (
              <button
                id="cta-proceed"
                className="primary"
                disabled={busy}
                onClick={review}
              >
                Tiếp tục xếp lịch
                <ArrowRight />
              </button>
            )}
            {view === "review" &&
              (progress ? (
                <button
                  className="danger"
                  onClick={() => api.cancel().catch(report)}
                >
                  <Square />
                  Dừng xếp lịch
                </button>
              ) : (
                <button
                  className="primary"
                  id="cta-solve"
                  disabled={busy}
                  onClick={run}
                >
                  <Play />
                  Bắt đầu xếp lịch tự động
                </button>
              ))}
            {view === "results" &&
              batch &&
              active &&
              [false, true].map((byRoom) => (
                <button
                  key={String(byRoom)}
                  id={byRoom ? "cta-export-room" : "cta-export-course"}
                  className={byRoom ? "primary" : ""}
                  onClick={() =>
                    api.export(batch.catalog, active, byRoom).catch(report)
                  }
                >
                  <Download />
                  Xuất CSV theo {byRoom ? "phòng" : "môn"}
                </button>
              ))}
          </div>
        </header>
        {error && (
          <div role="alert">
            <CircleAlert />
            {error}
            <button
              aria-label="Đóng thông báo"
              onClick={() => update({ error: "" })}
            >
              <X />
            </button>
          </div>
        )}
        {pending.length > 0 && (
          <div className="warning">
            {pending.length} đợt chưa lưu. Giữ cửa sổ mở để thử lại.
            <button id="btn-retry-save" disabled={busy} onClick={retry}>
              <RotateCw />
              Lưu lại vào Lịch sử
            </button>
          </div>
        )}
        <section className="stage" key={view}>
          {screen()}
        </section>
        <footer>
          <div role="status">{message}</div>
          <span className={init.data?.dbReady ? "online" : ""}>
            <Database />
            {init.isPending
              ? "Đang kết nối…"
              : init.data?.dbReady
                ? "MongoDB đã kết nối"
                : "Ngoại tuyến · Chưa lưu được lịch sử"}
          </span>
        </footer>
      </main>
    </div>
  );
}
