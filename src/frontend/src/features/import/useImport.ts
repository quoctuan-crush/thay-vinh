import { useState } from "react";
import { edit, update, useDesk, current } from "../../store/exam.store";
import { api, ApiError } from "../../services/api";
import { imported } from "../catalog/catalog.service";
import { action } from "../../store/actions";
import { classify } from "../../utils/format";

export function useImport() {
  const uploads = useDesk((s) => s.uploads);
  const busy = useDesk((s) => s.busy);
  const [fix, setFix] = useState(-1);
  function load(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files);
    void action(async () => {
      const staged = [...current().uploads];
      const seen = new Set<number>();
      for (const file of selected) {
        if (file.size > 15 * 1024 * 1024)
          throw Error(file.name + " vượt 15 MB.");
        const text = await file.text();
        const slot = classify(file.name, text);
        if (seen.has(slot))
          throw Error("Có hai tệp cùng loại. Hãy chọn một tệp cho mỗi bảng.");
        seen.add(slot);
        staged[slot] = { name: file.name, text };
      }
      update({
        uploads: staged,
        message: "Đã nhận tệp. Kiểm tra nội dung trước khi nhập bảng.",
      });
      setFix(-1);
    });
  }
  function apply() {
    return action(async () => {
      const { draft } = current();
      const [csv, slotCsv, roomCsv, dimacs] = uploads.map((f) => f?.text);
      try {
        const data = await api.parse({
          csv,
          slotCsv,
          roomCsv,
          dimacs,
          slots: draft.slots.map((s) => ({ slotId: s.slotId })),
        });
        edit(imported(data, draft, csv !== undefined || dimacs !== undefined));
        update({
          uploads: Array(4).fill(null),
          row: 0,
          view:
            csv !== undefined || dimacs !== undefined
              ? "courses"
              : slotCsv !== undefined
                ? "slots"
                : "rooms",
          message: "Đã nhập dữ liệu từ tệp.",
        });
      } catch (e) {
        if (e instanceof ApiError)
          setFix(
            ["CSV", "Ca thi", "Phòng thi", "DIMACS"].indexOf(
              e.detail.source ?? "",
            ),
          );
        throw e;
      }
    });
  }
  function change(i: number, text?: string) {
    if (busy) return;
    update({
      uploads: uploads.map((v, k) =>
        k !== i ? v : v && text !== undefined ? { ...v, text } : null,
      ),
    });
    if (i === fix && text === undefined) setFix(-1);
  }
  return { uploads, busy, fix, setFix, load, apply, change };
}
