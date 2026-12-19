import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { parseCol } from "../../src/engine/src/intake/parsers/dimacs";
import { parseStuCrs } from "../../src/engine/src/intake/parsers/stu-crs";

export function readUtf8(path: string) {
  return new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(path));
}
function convert(args: string[]) {
  const {
    values: { col, stu, crs, out, help },
  } = parseArgs({
    args,
    options: {
      col: { type: "string" },
      stu: { type: "string" },
      crs: { type: "string" },
      out: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (help) {
    console.log(
      "npm run convert -- --col graph.col --out graph.json\nnpm run convert -- --stu data.stu --crs data.crs --out courses.csv",
    );
    return;
  }
  if (!out) throw Error("Cần đường dẫn --out.");
  let content: string;
  if (col && !stu && !crs)
    content = JSON.stringify(parseCol(readUtf8(col)), null, 2);
  else if (stu && crs && !col) {
    const { enrollments } = parseStuCrs(readUtf8(stu), readUtf8(crs));
    // All identifiers are validated and cannot contain delimiters or quotes.
    const rows = enrollments.map(({ studentId, courseId }) =>
      [studentId, courseId, "Môn " + courseId, "", 0].join(","),
    );
    content =
      "\uFEFFma_sv,ma_mon,ten_mon,ca_cho_phep,phong_may\r\n" +
      rows.join("\r\n") +
      "\r\n";
  } else throw Error("Chọn cặp --stu và --crs hoặc chỉ --col.");
  writeFileSync(out, content, { flag: "wx" });
}
if (require.main === module) {
  try {
    convert(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
