import type { Draft, Upload } from "../../app/navigation";
import { inspectDraft } from "./draft";
import { inspectStagedFiles } from "./staged";
// React shares reports across pages and the sidebar for the same immutable store snapshot.
const drafts = new WeakMap<Draft, ReturnType<typeof inspectDraft>>();
const staged = new WeakMap<
  Draft,
  WeakMap<(Upload | null)[], ReturnType<typeof inspectStagedFiles>>
>();
export function selectDraftReport(draft: Draft) {
  let report = drafts.get(draft);
  if (!report) {
    report = inspectDraft(draft);
    drafts.set(draft, report);
  }
  return report;
}
export function selectFileReport(uploads: (Upload | null)[], draft: Draft) {
  let cache = staged.get(draft);
  if (!cache) {
    cache = new WeakMap();
    staged.set(draft, cache);
  }
  let report = cache.get(uploads);
  if (!report) {
    report = inspectStagedFiles(uploads, draft);
    cache.set(uploads, report);
  }
  return report;
}
