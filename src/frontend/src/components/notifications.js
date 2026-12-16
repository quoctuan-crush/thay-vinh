import { icon } from "./icons.js";
import { esc } from "../entities/format.js";

function setStatus(text, isError = false) {
  const el = document.getElementById("status-note");
  if (!el) return;
  el.textContent = text || "";
  el.classList.toggle("error", Boolean(isError));
}

function toast(text, isError = false) {
  const box = document.getElementById("toast-box");
  const item = document.createElement("div");
  item.className = "toast-item" + (isError ? " err" : "");
  item.innerHTML = `${icon(isError ? "alert" : "check")} <span>${esc(text)}</span>`;
  box.appendChild(item);
  setTimeout(() => {
    item.style.opacity = "0";
    item.style.transform = "translateY(8px)";
    item.style.transition = "all 0.22s ease";
    setTimeout(() => item.remove(), 230);
  }, 3100);
}

export { setStatus, toast };
