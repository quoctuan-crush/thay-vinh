const CODE_RE = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/;

function plainText(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d");
}

function splitCodes(raw) {
  return String(raw || "")
    .split(/[\s,|;]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function esc(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseDmyToIso(dmy) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(dmy || "").trim());
  if (!m) return null;
  const dd = Number(m[1]), mm = Number(m[2]), yyyy = Number(m[3]);
  const dt = new Date(yyyy, mm - 1, dd);
  if (dt.getFullYear() !== yyyy || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return null;
  return `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

function isoToDmy(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "").trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function parseSeeds(raw) {
  const tokens = splitCodes(raw);
  if (!tokens.length) return null;
  const nums = tokens.map((t) => (/^\d+$/.test(t) ? Number(t) : -1));
  if (nums.some((n) => n < 0 || n > 2147483647) || new Set(nums).size !== nums.length) return null;
  return nums;
}

export { CODE_RE, esc, isoToDmy, parseDmyToIso, parseSeeds, plainText, splitCodes };
