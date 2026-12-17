// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  renderHook,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  DEFAULT_CONFIG,
  type Catalog,
  type Save,
  type SolveEvent,
} from "../../shared/contracts";
import { current, update, useDesk } from "../src/entities/store";
import { useExam } from "../src/hooks/useExam";
import { api } from "../src/services/api";

const catalog: Catalog = {
  courses: [
    {
      courseId: "M1",
      name: "Toán",
      enrolled: 10,
      requireLab: false,
      allowedSlotIds: ["C1"],
      conflictIds: [],
    },
  ],
  slots: ["07:30", "08:30"].map((time, i) => ({
    slotId: "C" + (i + 1),
    date: "2027-05-20",
    time,
    invigilators: 2,
    maxRooms: 1,
  })),
  rooms: [
    {
      roomId: "P1",
      building: "A",
      capacity: 20,
      lab: false,
      availableSlotIds: ["C1", "C2"],
    },
  ],
  invigilatorsPerRoom: 2,
  enrollments: [],
};
const config = { ...DEFAULT_CONFIG, algorithms: ["DSATUR"], seeds: [17] };
const progress = {
  type: "progress",
  finished: 0,
  total: 1,
  message: "Đang chạy",
} as const;

function stream(...events: SolveEvent[]) {
  return new Response(events.map((event) => JSON.stringify(event)).join("\n"));
}

async function setup() {
  update({ view: "review", prepared: catalog, config, seeds: "17" });
  vi.spyOn(api, "init").mockResolvedValue({
    dbReady: false,
    dbError: "Offline",
    rlReady: false,
  });
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: 0 } },
  });
  const { result } = renderHook(() => useExam(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  await waitFor(() => expect(result.current.init.isSuccess).toBe(true));
  return result;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  update(useDesk.getInitialState(), true);
});

test("a domain error takes the user back to the exact grid row and releases the UI", async () => {
  const hook = await setup();
  update({ row: 3 });
  vi.spyOn(api, "solve").mockResolvedValue(
    stream(progress, {
      type: "error",
      source: "grid",
      line: 1,
      field: "durationMinutes",
      code: "NO_DURATION_SLOT",
      message: "Không đủ thời gian.",
    }),
  );
  await act(() => hook.current.run());
  expect(current()).toMatchObject({
    view: "courses",
    row: 0,
    error: "Dòng 1 · Không đủ thời gian.",
    busy: false,
    progress: undefined,
    pending: [],
  });
});

test("an offline result stays exportable with the settings used to solve it", async () => {
  const hook = await setup();
  // The draft requested RL, but the server has no policy ready.
  update({ config: { ...config, enableRl: true } });
  const options = { ...config, roomIds: ["P1"] };
  const pending: Save = {
    id: "offline",
    action: "save",
    catalog,
    config: options,
    status: "COMPLETED",
    runs: [
      {
        algorithm: "DSATUR",
        seed: 17,
        status: "SUCCEEDED",
        slotsUsed: 1,
        finalPenalty: 0,
        schedule: [
          {
            courseId: "M1",
            slotId: "C1",
            date: "2027-05-20",
            enrolled: 10,
            rooms: [
              { roomId: "P1", building: "A", allocated: 10, capacity: 20 },
            ],
          },
        ],
      },
    ],
  };
  const solve = vi.spyOn(api, "solve").mockResolvedValue(
    stream(progress, {
      type: "result",
      id: pending.id,
      status: pending.status,
      message: "Đã có lịch.",
      runs: pending.runs,
      saved: false,
      pendingSave: pending,
    }),
  );
  await act(() => hook.current.run());
  expect(solve).toHaveBeenCalledWith(catalog, options);
  expect(current()).toMatchObject({
    view: "results",
    pending: [pending],
    busy: false,
  });
  const download = vi.spyOn(api, "export").mockResolvedValue(undefined);
  update({ config: { ...config, weights: [0, 0, 0, 0] } });
  await act(() => hook.current.exportCsv(true));
  expect(download).toHaveBeenCalledWith(
    { catalog, config: options, status: pending.status, runs: pending.runs },
    pending.runs[0],
    true,
  );
});

test("an interrupted stream does not fabricate results or start a second run", async () => {
  const hook = await setup();
  const solve = vi.spyOn(api, "solve").mockResolvedValue(stream(progress));
  await act(async () => {
    await Promise.all([hook.current.run(), hook.current.run()]);
  });
  expect(solve).toHaveBeenCalledTimes(1);
  expect(current().error).toContain("Luồng bị ngắt");
  expect(current()).toMatchObject({
    view: "review",
    busy: false,
    progress: undefined,
    batch: undefined,
    pending: [],
  });
});

test("Escape requests cancellation while the response is still pending", async () => {
  const hook = await setup();
  const cancel = vi.spyOn(api, "cancel").mockResolvedValue(new Response());
  let release!: (res: Response) => void;
  vi.spyOn(api, "solve").mockReturnValue(
    new Promise((resolve) => {
      release = resolve;
    }),
  );
  await act(async () => {
    const running = hook.current.run();
    fireEvent.keyDown(window, { key: "Escape" });
    release(
      stream(progress, {
        type: "result",
        id: "stop",
        status: "CANCELLED",
        message: "Đã dừng",
        saved: true,
        pendingSave: null,
        runs: [],
      }),
    );
    await running;
  });
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(current()).toMatchObject({
    view: "review",
    progress: undefined,
    busy: false,
    batch: { status: "CANCELLED", runs: [] },
  });
});

test("a failed retry keeps only the unsaved batches and guards against closing the window", async () => {
  const hook = await setup();
  const pending: Save = {
    action: "save",
    id: "one",
    catalog,
    config,
    runs: [],
    status: "CANCELLED",
  };
  const second = { ...pending, id: "two" };
  update({ pending: [pending, second] });
  const retry = vi
    .spyOn(api, "retry")
    .mockResolvedValueOnce({ saved: true })
    .mockRejectedValueOnce(new Error("Chưa lưu được"))
    .mockResolvedValueOnce({ saved: true });
  await act(() => hook.current.retry());
  expect(current().pending).toEqual([second]);
  expect(current().error).toBe("Chưa lưu được");
  expect(
    window.dispatchEvent(new Event("beforeunload", { cancelable: true })),
  ).toBe(false);
  await act(() => hook.current.retry());
  expect(retry.mock.calls.map(([data]) => data.id)).toEqual([
    "one",
    "two",
    "two",
  ]);
  expect(current().pending).toEqual([]);
  expect(
    window.dispatchEvent(new Event("beforeunload", { cancelable: true })),
  ).toBe(true);
});
