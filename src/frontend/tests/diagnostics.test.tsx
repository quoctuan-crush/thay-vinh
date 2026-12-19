// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Layout } from "../src/app/Layout";
import { api } from "../src/services/api";
import {
  current,
  emptyDraft,
  go,
  reset,
  update,
} from "../src/store/exam.store";
import {
  autoFixDraft,
  autoFixStagedFile,
  inspectDraft,
  inspectStagedFiles,
  parseFilePreview,
} from "../src/features/validation/diagnostics";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  reset();
});

test("inspectStagedFiles detects multi-line CSV and cross-file DIMACS errors", () => {
  const draft = emptyDraft();
  const badCourseCsv = [
    "ma_mon,ten_mon,so_sv,ca_cho_phep,phong_may,mon_xung_dot",
    "AI301,Trí tuệ nhân tạo,40,C1,C2,1,AI301",
    "DB202,Cơ sở dữ liệu,0,C99,0,NO_SUCH",
  ].join("\n");
  const badDimacs = ["p edge 5 2", "e 1 1"].join("\n");

  const report = inspectStagedFiles(
    [
      { name: "courses.csv", text: badCourseCsv },
      null,
      null,
      { name: "graph.col", text: badDimacs },
    ],
    draft,
  );

  expect(report.errorCount).toBeGreaterThanOrEqual(4);
  expect(report.issues.some((i) => i.code === "COLUMN_COUNT")).toBe(true);
  expect(report.issues.some((i) => i.code === "INVALID_ENROLLED")).toBe(true);
  expect(report.issues.some((i) => i.code === "UNKNOWN_SLOT")).toBe(true);
  expect(report.issues.some((i) => i.code === "SELF_CONFLICT")).toBe(true);
});

test("inspectStagedFiles passes valid coordinated CSV and DIMACS files", () => {
  const draft = emptyDraft();
  const slotsCsv = [
    "ma_ca,ngay_thi,gio_bat_dau,so_giam_thi,so_phong_toi_da",
    "S1,10/06/2027,07:30,6,3",
    "S2,10/06/2027,13:30,6,3",
  ].join("\n");
  const roomsCsv = [
    "ma_phong,toa_nha,so_cho,phong_may,ca_mo_phong",
    "LAB1,Tòa A,45,1,S1|S2",
  ].join("\n");
  const coursesCsv = [
    "ma_mon,ten_mon,so_sv,phong_may,ca_cho_phep",
    "IT101,Nhập môn lập trình,40,1,S1|S2",
    "IT102,Cấu trúc dữ liệu,35,1,S1|S2",
  ].join("\n");
  const dimacs = ["p edge 2 1", "e 1 2"].join("\n");

  const report = inspectStagedFiles(
    [
      { name: "courses.csv", text: coursesCsv },
      { name: "slots.csv", text: slotsCsv },
      { name: "rooms.csv", text: roomsCsv },
      { name: "conflicts.col", text: dimacs },
    ],
    draft,
  );

  expect(report.errorCount).toBe(0);
  expect(report.warningCount).toBe(0);
});

test("autoFixStagedFile repairs dates, times, boolean lab flags, pipe lists, and DIMACS edges", () => {
  const messySlots = [
    "ma_ca,ngay_thi,gio_bat_dau,so_giam_thi,so_phong_toi_da",
    "C1,2027-06-05,7:30,6,3",
    "C2,5/6/2027,13h5,6,3",
  ].join("\n");
  const fixedSlots = autoFixStagedFile(1, messySlots);
  expect(fixedSlots.fixedCount).toBeGreaterThan(0);
  expect(fixedSlots.text).toContain("05/06/2027,07:30");
  expect(fixedSlots.text).toContain("05/06/2027,13:05");

  const messyCourses = [
    "ma_mon,ten_mon,so_sv,phong_may,ca_cho_phep",
    'IT1,Môn 1,30,có,"C1, C2"',
  ].join("\n");
  const fixedCourses = autoFixStagedFile(0, messyCourses);
  expect(fixedCourses.text).toContain("IT1,Môn 1,30,1,C1|C2");

  const messyDimacs = ["p edge 3 99", "e 1 2", "e 2 1", "e 2 2"].join("\n");
  const fixedDimacs = autoFixStagedFile(3, messyDimacs);
  expect(fixedDimacs.text).toBe("p edge 3 1\ne 1 2");

  const preview = parseFilePreview(1, fixedSlots.text);
  expect(preview.headers).toHaveLength(5);
  expect(preview.rows).toHaveLength(2);
});

test("inspectDraft flags missing lab rooms, capacity overflow, fixed-slot, and clique conflicts", () => {
  const draft = emptyDraft();
  draft.rooms = [
    {
      roomId: "A101",
      building: "Tòa A",
      capacity: "30",
      lab: false,
      availableSlotIds: "",
    },
  ];
  draft.courses = [
    {
      courseId: "CS1",
      name: "Môn 1",
      enrolled: "50",
      lecturer: "GV A",
      durationMinutes: "90",
      requireLab: false,
      allowedSlotIds: "C1",
      conflictIds: "CS2",
      studentIds: "",
    },
    {
      courseId: "CS2",
      name: "Môn 2",
      enrolled: "20",
      lecturer: "GV A",
      durationMinutes: "90",
      requireLab: true,
      allowedSlotIds: "C1",
      conflictIds: "",
      studentIds: "SV1, SV2",
    },
  ];

  const health = inspectDraft(draft);
  expect(health.errorCount).toBeGreaterThanOrEqual(3);
  expect(
    health.issues.some((i) => i.title.includes("vượt sức chứa phòng/ca")),
  ).toBe(true);
  expect(health.issues.some((i) => i.title.includes("thiếu phòng máy"))).toBe(
    true,
  );
  expect(
    health.issues.some((i) => i.title.includes("Xung đột ca cố định")),
  ).toBe(true);

  const repaired = autoFixDraft(draft);
  expect(repaired.draft.courses[1].enrolled).toBe("2");
});

test("Sources and dedicated Audit workspace inspect errors and jump seamlessly", () => {
  vi.spyOn(api, "history").mockResolvedValue({ items: [] });
  vi.spyOn(api, "init").mockResolvedValue({
    dbReady: true,
    dbError: null,
    rlReady: true,
  });
  update({
    uploads: [
      {
        name: "bad_courses.csv",
        text: "ma_mon,ten_mon,so_sv\nMATH101,Toán,0",
      },
      null,
      null,
      null,
    ],
  });
  go("sources");

  render(
    <QueryClientProvider client={new QueryClient()}>
      <Layout />
    </QueryClientProvider>,
  );

  expect(screen.getByText(/1 lỗi cần sửa/)).toBeTruthy();
  fireEvent.click(screen.getByText("Sửa dòng 2"));
  expect(screen.getByLabelText("Nội dung tệp")).toBeTruthy();

  fireEvent.click(screen.getByText("Trạm kiểm tra dữ liệu"));
  expect(current().view).toBe("audit");
  expect(screen.getByText(/Phát hiện/)).toBeTruthy();
});

test("retains accents and recognizes the same lecturer across Unicode forms", () => {
  const draft = {
    courses: ["Lan", "Lân"].map((lecturer, i) => ({
      courseId: "M" + i,
      lecturer,
      name: "Môn " + i,
      studentIds: "",
      conflictIds: "",
      enrolled: "1",
      durationMinutes: "90",
      requireLab: false,
      allowedSlotIds: "",
    })),
    slots: [],
    rooms: [],
    invigilatorsPerRoom: 1,
  };
  expect(inspectDraft(draft).stats.conflictEdges).toBe(0);
  draft.courses[0].lecturer = " LÂN ".normalize("NFD");
  expect(inspectDraft(draft).stats.conflictEdges).toBe(1);
});
