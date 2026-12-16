import { useState } from "react";
import { UploadCloud, Download, FileCheck2, X, ArrowRight } from "lucide-react";
import { templates } from "../types/catalog";
import { edit, update, useDesk, current } from "../entities/store";
import { api, ApiError } from "../services/api";
import { imported } from "../services/catalog";
import { action } from "../hooks/useExam";
import { classify, download } from "../entities/format";

const names = [
  "Môn thi hoặc đăng ký",
  "Ca thi",
  "Phòng thi",
  "Đồ thị xung đột",
];
export function Sources() {
  const { uploads, busy, draft } = useDesk();
  const [fix, setFix] = useState(-1);
  function load(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files);
    void action(async () => {
      const staged = [...current().uploads];
      for (const file of selected) {
        if (file.size > 15 * 1024 * 1024)
          throw Error(file.name + " vượt 15 MB.");
        const text = await file.text();
        staged[classify(file.name, text)] = { name: file.name, text };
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
  return (
    <article
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        load(e.dataTransfer.files);
      }}
    >
      <div className="between">
        <h2>Chọn hoặc kéo thả tệp vào đây</h2>
        <button
          className="primary"
          disabled={busy || !uploads.some(Boolean)}
          onClick={apply}
        >
          Nhập vào bảng
          <ArrowRight />
        </button>
      </div>
      <p>
        Hệ thống nhận dạng tệp theo tiêu đề. Mỗi tệp tối đa 15 MB. Các bảng
        tương ứng sẽ được thay thế.
      </p>
      <div className="columns">
        {names.map((title, i) => (
          <div key={title} className="drop">
            <label>
              {uploads[i] ? <FileCheck2 /> : <UploadCloud />}
              <b>{title}</b>
              <span>
                {uploads[i]?.name ??
                  (i === 3 ? "COL / DIMACS · tùy chọn" : "Chọn tệp CSV")}
              </span>
              <input
                aria-label={title}
                type="file"
                disabled={busy}
                accept=".csv,.col,.dim,.dimacs,.edge,.txt"
                multiple
                onChange={(e) => {
                  load(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            {uploads[i] && (
              <div className="actions">
                <button onClick={() => setFix(i)}>Xem và sửa</button>
                <button
                  aria-label={"Bỏ " + title}
                  onClick={() =>
                    update({
                      uploads: uploads.map((v, k) => (i === k ? null : v)),
                    })
                  }
                >
                  <X />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {uploads[fix] && (
        <div className="inset">
          <h3>Sửa nội dung · {uploads[fix].name}</h3>
          <textarea
            aria-label="Nội dung tệp"
            rows={7}
            value={uploads[fix].text}
            onChange={(e) =>
              update({
                uploads: uploads.map((v, i) =>
                  i === fix && v ? { ...v, text: e.target.value } : v,
                ),
              })
            }
          />
          <button onClick={() => setFix(-1)}>Đóng trình sửa</button>
        </div>
      )}
      <h3>Tải tệp mẫu</h3>
      <div className="actions">
        {templates.map(([title, header]) => (
          <button
            key={title}
            onClick={() =>
              download(
                new Blob(["\uFEFF" + header + "\r\n"], { type: "text/csv" }),
                title + ".csv",
              )
            }
          >
            <Download />
            {title}
          </button>
        ))}
      </div>
    </article>
  );
}
