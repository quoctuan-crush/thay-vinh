export const lecturerKey = (name?: string | null) =>
  (name ?? "").normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
