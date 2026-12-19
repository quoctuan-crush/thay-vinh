// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { Batch } from "../../shared/contracts";
import { Results } from "../src/features/results/ResultsPage";
import { Compare } from "../src/features/results/ComparePage";
import { computeSlotMetrics } from "../src/features/results/charts/SlotLoadChart";
import { penaltyItems } from "../src/features/results/charts/RoomAndPenaltyVisual";
import { current, reset } from "../src/store/exam.store";

afterEach(() => {
  cleanup();
  reset();
});

const sampleBatch: Batch = {
  status: "COMPLETED",
  config: {
    algorithms: ["DSATUR", "WP"],
    seeds: [17],
    weights: [3, 1, 5, 2],
    limitMs: 20000,
    enableRl: true,
    maxRlSteps: 40,
  },
  catalog: {
    invigilatorsPerRoom: 2,
    slots: [
      {
        slotId: "C1",
        date: "2027-01-04",
        time: "07:30",
        invigilators: 6,
        maxRooms: 3,
      },
      {
        slotId: "C2",
        date: "2027-01-04",
        time: "13:30",
        invigilators: 6,
        maxRooms: 3,
      },
      {
        slotId: "C3",
        date: "2027-01-05",
        time: "07:30",
        invigilators: 6,
        maxRooms: 3,
      },
    ],
    rooms: [
      {
        roomId: "A101",
        building: "A",
        capacity: 40,
        lab: false,
        availableSlotIds: ["C1", "C2", "C3"],
      },
      {
        roomId: "B201",
        building: "B",
        capacity: 20,
        lab: false,
        availableSlotIds: ["C1", "C2", "C3"],
      },
      {
        roomId: "LAB1",
        building: "C",
        capacity: 30,
        lab: true,
        availableSlotIds: ["C1", "C2", "C3"],
      },
    ],
    courses: [
      {
        courseId: "MATH",
        name: "Toán cao cấp",
        enrolled: 46,
        lecturer: "GV 1",
        durationMinutes: 90,
        requireLab: false,
        allowedSlotIds: ["C1", "C2", "C3"],
        conflictIds: [],
      },
      {
        courseId: "WEB",
        name: "Lập trình Web",
        enrolled: 25,
        lecturer: "GV 2",
        durationMinutes: 90,
        requireLab: true,
        allowedSlotIds: ["C1", "C2", "C3"],
        conflictIds: [],
      },
    ],
    enrollments: [
      { studentId: "SV01", courseId: "MATH" },
      { studentId: "SV01", courseId: "WEB" },
    ],
  },
  runs: [
    {
      algorithm: "DSATUR",
      seed: 17,
      status: "SUCCEEDED",
      optimization: "RL_APPLIED",
      baselinePenalty: 25,
      finalPenalty: 11,
      penaltyBreakdown: {
        adjacent: 1,
        sameDay: 1,
        extraRooms: 1,
        extraBuildings: 1,
      },
      slotsUsed: 2,
      elapsedMs: 42,
      schedule: [
        {
          courseId: "MATH",
          slotId: "C1",
          date: "2027-01-04",
          enrolled: 46,
          rooms: [
            { roomId: "A101", building: "A", allocated: 40, capacity: 40 },
            { roomId: "B201", building: "B", allocated: 6, capacity: 20 },
          ],
        },
        {
          courseId: "WEB",
          slotId: "C2",
          date: "2027-01-04",
          enrolled: 25,
          rooms: [
            { roomId: "LAB1", building: "C", allocated: 25, capacity: 30 },
          ],
        },
      ],
    },
    {
      algorithm: "WP",
      seed: 17,
      status: "SUCCEEDED",
      optimization: "BASELINE_KEPT",
      baselinePenalty: 19,
      finalPenalty: 19,
      slotsUsed: 2,
      elapsedMs: 31,
      schedule: [
        {
          courseId: "WEB",
          slotId: "C1",
          date: "2027-01-04",
          enrolled: 25,
          rooms: [
            { roomId: "LAB1", building: "C", allocated: 25, capacity: 30 },
          ],
        },
      ],
    },
  ],
};

test("shows weighted engine counts alongside slot metrics", () => {
  const schedule = sampleBatch.runs[0].schedule!;
  const slotMetrics = computeSlotMetrics(sampleBatch.catalog, schedule);
  expect(slotMetrics).toHaveLength(3);
  expect(slotMetrics[0].enrolled).toBe(46);
  expect(slotMetrics[0].openedCapacity).toBe(60);
  expect(slotMetrics[2].enrolled).toBe(0);

  const penalties = penaltyItems(
    sampleBatch.runs[0],
    sampleBatch.config.weights,
  );
  // 1 shared student in C1 & C2 on same day (adjacent=1 -> 3, sameDay=1 -> 1) + 1 extra room (5) + 1 extra building (2) = 11
  expect(penalties.map((p) => p.score)).toEqual([3, 1, 5, 2]);
});

test("Results renders interactive slot load and room utilization charts", () => {
  render(<Results batch={sampleBatch} run={sampleBatch.runs[0]} />);
  expect(
    screen.getByRole("img", {
      name: /Biểu đồ tải sinh viên và sức chứa theo từng ca thi/,
    }),
  ).toBeTruthy();
  expect(screen.getByRole("img", { name: /Tỷ lệ lấp đầy ghế/ })).toBeTruthy();

  // Clicking room LAB1 in the room frequency list filters the table to WEB only
  fireEvent.click(screen.getByRole("button", { name: /LAB1/ }));
  expect(screen.getByText("Lập trình Web")).toBeTruthy();
  expect(screen.queryByText("Toán cao cấp")).toBeNull();
});

test("Compare renders grouped penalty/slots chart and runtime bars", () => {
  render(<Compare batch={sampleBatch} />);
  expect(
    screen.getByRole("img", {
      name: /Biểu đồ cột so sánh các phương án xếp lịch/,
    }),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Số ca dùng" }));
  fireEvent.click(screen.getByRole("button", { name: "WP #17" }));
  expect(current().view).toBe("results");
  expect(current().selected).toBe(1);
});

test("legacy runs keep only the recorded penalty", () => {
  expect(penaltyItems(sampleBatch.runs[1], sampleBatch.config.weights)).toEqual(
    [],
  );
});
