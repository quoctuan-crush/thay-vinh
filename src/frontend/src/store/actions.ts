import { ApiError } from "../services/api";
import { InputIssue } from "../features/catalog/catalog.service";
import { current, update } from "./exam.store";

export function report(err: unknown) {
  const problem = err instanceof ApiError ? err.detail : undefined;
  const message =
    (problem?.line ? "Dòng " + problem.line + " · " : "") +
    (err instanceof Error ? err.message : "Không thể xử lý thao tác.");
  if (err instanceof InputIssue)
    update({ view: err.view, row: err.row, error: message });
  else if (problem?.source === "grid")
    update({ view: "courses", row: (problem.line ?? 1) - 1, error: message });
  else update({ error: message });
}
export async function action(fn: () => Promise<void>) {
  if (current().busy || current().progress) return;
  update({ busy: true, error: "" });
  try {
    await fn();
  } catch (err) {
    report(err);
  } finally {
    update({ busy: false });
  }
}
