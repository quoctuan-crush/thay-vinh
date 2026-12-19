export function iso(raw: string) {
  const parts = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
  if (parts && parts[3] !== "0000") {
    const day =
      parts[3] +
      "-" +
      parts[2].padStart(2, "0") +
      "-" +
      parts[1].padStart(2, "0");
    if (
      Number.isFinite(Date.parse(day)) &&
      new Date(day).toISOString().slice(0, 10) === day
    )
      return day;
  }
  return "";
}
export function dmy(date: string) {
  return date.split("-").reverse().join("/");
}
