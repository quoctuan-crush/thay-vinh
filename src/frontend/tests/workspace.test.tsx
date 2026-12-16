// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Layout } from "../src/components/Layout";
import { api } from "../src/services/api";
import { current, reset, go } from "../src/entities/store";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  reset();
});
function setup() {
  go("home");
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
