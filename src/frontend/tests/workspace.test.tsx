// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DEFAULT_CONFIG } from "../../shared/contracts";
import { History } from "../src/features/history/HistoryPage";
import { Layout } from "../src/app/Layout";
import { api } from "../src/services/api";
import { current, reset, go, update } from "../src/store/exam.store";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  reset();
});
function setup() {
  go("home");
  vi.spyOn(api, "history").mockResolvedValue({ items: [] });
  vi.spyOn(api, "init").mockResolvedValue({
    dbReady: true,
    dbError: null,
    rlReady: true,
  });
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <Layout />
    </QueryClientProvider>,
  );
}
test("navigates to the course editor and updates the draft", () => {
  setup();
  fireEvent.click(screen.getByText("Nhập trực tiếp"));
  fireEvent.click(screen.getByText("Thêm dòng"));
  fireEvent.change(screen.getByLabelText("Mã môn dòng 1"), {
    target: { value: "MATH" },
  });
  expect(current().draft.courses[0].courseId).toBe("MATH");
});
test("shows the row validation error and focuses the correct screen", async () => {
  setup();
  fireEvent.click(screen.getByText("Xếp lịch thi"));
  expect((await screen.findByRole("alert")).textContent).toContain("môn thi");
  expect(current().view).toBe("courses");
});

test("Insert and F4 dispatch editor actions and restore keyboard focus", () => {
  setup();
  fireEvent.click(screen.getByText("Nhập trực tiếp"));
  fireEvent.keyDown(window, { key: "Insert" });
  expect(current().draft.courses).toHaveLength(1);
  expect(document.activeElement).toBe(screen.getByLabelText("Mã môn dòng 1"));
  fireEvent.keyDown(window, { key: "F4" });
  expect(screen.getByLabelText("Mã sinh viên")).toBeTruthy();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByLabelText("Mã sinh viên")).toBeNull();
});
test("removes keyboard handlers when remounting", () => {
  const view = setup();
  fireEvent.click(screen.getByText("Nhập trực tiếp"));
  view.unmount();
  fireEvent.keyDown(window, { key: "Insert" });
  expect(current().draft.courses).toHaveLength(0);
});
test("Ctrl+Enter triggers validation and blocks duplicate actions while busy", async () => {
  setup();
  fireEvent.click(screen.getByText("Nhập trực tiếp"));
  fireEvent.keyDown(window, { key: "Enter", ctrlKey: true });
  fireEvent.keyDown(window, { key: "Insert" });
  expect((await screen.findByRole("alert")).textContent).toContain("môn thi");
  expect(current().draft.courses).toHaveLength(0);
});
test("keeps a modified two-slot draft until the user confirms a new exam", () => {
  setup();
  fireEvent.click(screen.getByText("Nhập trực tiếp"));
  fireEvent.click(screen.getByRole("button", { name: /Ca thi · 2/ }));
  fireEvent.change(screen.getByLabelText("Mã ca dòng 1"), {
    target: { value: "SANG" },
  });
  fireEvent.click(screen.getByText("Kỳ thi mới"));
  fireEvent.click(screen.getByText("Giữ bản nháp"));
  expect(current().draft.slots[0].slotId).toBe("SANG");
  fireEvent.click(screen.getByText("Kỳ thi mới"));
  fireEvent.click(screen.getByText("Xóa nháp, tạo kỳ mới"));
  expect(current().dirty).toBe(false);
  expect(current().draft.slots[0].slotId).toBe("C1");
});
test("a staged upload also requires confirmation before reset", () => {
  update({
    uploads: [
      { name: "courses.csv", text: "ma_mon,ten_mon" },
      null,
      null,
      null,
    ],
  });
  setup();
  fireEvent.click(screen.getByText("Kỳ thi mới"));
  expect(screen.getByText("Giữ bản nháp")).toBeTruthy();
  expect(current().uploads[0]?.name).toBe("courses.csv");
});

test("opens the input for a stopped batch without modifying the current draft", async () => {
  const draft = current().draft;
  const id = "exam-history-1";
  vi.spyOn(api, "history").mockResolvedValue({
    items: [
      {
        id,
        createdAt: "2026-12-21T07:00:00Z",
        status: "CANCELLED",
        runsTotal: 0,
        succeeded: 0,
        courseCount: 1,
        slotCount: 2,
      },
    ],
  });
  const load = vi.spyOn(api, "load").mockResolvedValue({
    catalog: {
      courses: [
        {
          courseId: "MATH",
          name: "Toán",
          enrolled: 30,
          requireLab: false,
          conflictIds: [],
          allowedSlotIds: ["C1"],
        },
      ],
      enrollments: [],
      rooms: [],
      slots: [],
      invigilatorsPerRoom: 2,
    },
    config: DEFAULT_CONFIG,
    status: "CANCELLED",
    runs: [],
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <History dbName="exam_timetabling" />
    </QueryClientProvider>,
  );
  expect(screen.getByText(/exam_timetabling/)).toBeTruthy();
  fireEvent.click(await screen.findByRole("button", { name: "Dữ liệu" }));
  expect(await screen.findByText(id)).toBeTruthy();
  expect(load).toHaveBeenCalledWith(id);
  expect(screen.getByText(/chưa có kết quả/)).toBeTruthy();
  fireEvent.click(screen.getByText("Môn thi và sĩ số"));
  expect(screen.getByText(/MATH · Toán · 30/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
  expect(screen.queryByText(id)).toBeNull();
  expect(current().draft).toBe(draft);
});
