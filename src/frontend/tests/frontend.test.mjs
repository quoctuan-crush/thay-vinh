import test from "node:test";
import assert from "node:assert/strict";
import { parseDmyToIso, isoToDmy, parseSeeds, esc } from "../src/entities/format.js";
import { classifyFileContent } from "../src/hooks/files.js";
import { readEvents } from "../src/services/stream.js";
import { api } from "../src/services/api.js";
import { state, currentRun, markEdited } from "../src/entities/state.js";

test("Ngày thi theo lịch thực và năm nhuận", () => {
  assert.equal(parseDmyToIso("29/02/2027"), null);
  assert.equal(isoToDmy(parseDmyToIso("29/02/2028")), "29/02/2028");
});

test("Seed trùng hoặc vượt miền bị từ chối", () => {
  assert.deepEqual(parseSeeds("0; 17,31"), [0, 17, 31]);
  for (const value of ["", "1,1", "a", "-1", "2147483648"]) assert.equal(parseSeeds(value), null);
});

test("Nhận dạng bốn nguồn và tên môn an toàn", () => {
  assert.equal(classifyFileContent("mon.csv", "\uFEFFma_mon,ten_mon"), 0);
  assert.equal(classifyFileContent("ca.csv", "Mã ca;Ngày thi"), 1);
  assert.equal(classifyFileContent("phong.csv", "ma_phong,toa_nha"), 2);
  assert.equal(classifyFileContent("do-thi.col", "p edge 2 1"), 3);
  assert.throws(() => classifyFileContent("loi.csv", "khac"));
  assert.equal(esc("<a>&"), "&lt;a&gt;&amp;");
});

test("Chỉnh dữ liệu thì bỏ kết quả của bản nháp cũ", () => {
  state.outcomeCatalog = {};
  state.runs = [{status: "FAILED"}, {status: "SUCCEEDED", schedule: [{}]}];
  assert.equal(currentRun().status, "SUCCEEDED");
  markEdited();
  assert.equal(currentRun(), null);
  assert.equal(state.dirty, true);
});

test("NDJSON tách giữa ký tự tiếng Việt và thiếu xuống dòng cuối", async () => {
  const events = [{type: "progress", message: "Đã xếp"}, {type: "result"}];
  const bytes = new TextEncoder().encode(events.map(x => JSON.stringify(x)).join("\r\n\n"));
  const stream = new ReadableStream({start(controller) {
    for (const b of bytes) controller.enqueue(Uint8Array.of(b));
    controller.close();
  }});
  const actual = [];
  for await (const item of readEvents(stream)) actual.push(item);
  assert.deepEqual(actual, events);
  assert.equal(stream.locked, false);
});

test("Dịch vụ gửi đúng JSON và mã hóa mã lịch sử", async t => {
  const calls = [];
  t.mock.method(globalThis, "fetch", (url, options) => calls.push([url, options]));
  api.solve({catalog: {}, config: {}});
  api.remove("a/b");
  assert.equal(calls[0][0], "/api/solve/stream");
  assert.equal(calls[0][1].method, "POST");
  assert.deepEqual(JSON.parse(calls[0][1].body), {catalog: {}, config: {}});
  assert.deepEqual(calls[1], ["/api/history/a%2Fb", {method: "DELETE"}]);
});
