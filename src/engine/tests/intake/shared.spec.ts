import { iso } from "../../../shared/validation/date";
import { lecturerKey } from "../../../shared/validation/lecturer";
import { nameTooLong, CODE } from "../../../shared/validation/identifiers";
import { courseField } from "../../../shared/validation/csv-fields";
test("normalize dates and reject calendar overflows", () => {
  expect(iso("4/1/2027")).toBe("2027-01-04");
  expect(iso("04/01/2027")).toBe("2027-01-04");
  expect(iso("29/02/2027")).toBe("");
  expect(iso("29/2/2028")).toBe("2028-02-29");
  expect(iso("01/01/0000")).toBe("");
});
test("preserve lecturer accents but fold spaces, Unicode forms and case", () => {
  expect(lecturerKey(" Lan ")).not.toBe(lecturerKey("Lân"));
  expect(lecturerKey(" LÊ  LÂN ".normalize("NFD"))).toBe(lecturerKey("Lê Lân"));
  expect(lecturerKey(null)).toBe("");
});
test("both clients recognize course fields, codes and Unicode lengths", () => {
  expect(courseField(" Mã   môn ")).toBe("courseId");
  expect(courseField("courseId")).toBe("courseId");
  expect(CODE.test("A1.3_X")).toBe(true);
  expect(CODE.test("A 2")).toBe(false);
  expect(nameTooLong("🎓".repeat(160))).toBe(false);
  expect(nameTooLong("🎓".repeat(161))).toBe(true);
});
