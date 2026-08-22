import { escapeHtml } from "../utils/escape-html.js";

export function renderToast(toast) {
  return toast
    ? `<div class="toast toast--${escapeHtml(toast.type || "success")}" role="status">
        <span aria-hidden="true">${toast.type === "error" ? "!" : "✓"}</span>
        <p>${escapeHtml(toast.message)}</p>
      </div>`
    : "";
}
