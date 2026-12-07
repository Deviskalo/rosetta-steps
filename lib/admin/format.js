/* Formatting helpers for the React parts of the admin.
   These mirror the ones in public/assets/js/admin-store.js while that file is
   still shipped for the sections that have not been ported yet; once the last
   one moves across, the copies there can go. Keeping the output identical
   matters because the CSS was written against it. */

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

export function number(value) {
  return (Number(value) || 0).toLocaleString("en-US");
}

export function money(amount, withCents) {
  const value = Number(amount) || 0;
  const fixed = withCents || value % 1 !== 0;
  return (
    "$" +
    value.toLocaleString("en-US", {
      minimumFractionDigits: fixed ? 2 : 0,
      maximumFractionDigits: fixed ? 2 : 0
    })
  );
}

function parseDate(iso) {
  if (!iso) return null;
  const date = new Date(String(iso).length <= 10 ? iso + "T12:00:00" : iso);
  return isNaN(date.getTime()) ? null : date;
}

export function dateLabel(iso, style) {
  const date = parseDate(iso);
  if (!date) return "—";
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((startOfToday - startOfDate) / 86400000);

  if (style !== "long") {
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
  }

  let label = date.getDate() + " " + MONTH_NAMES[date.getMonth()];
  if (date.getFullYear() !== now.getFullYear() || style === "long") {
    label += " " + date.getFullYear();
  }
  return label;
}

export function timeLabel(iso) {
  const date = parseDate(iso);
  if (!date) return "";
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const suffix = hours >= 12 ? "pm" : "am";
  return (hours % 12 || 12) + ":" + minutes + " " + suffix;
}

export function initials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "RS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

const TONES = ["pink", "beige", "gold", "brown"];

export function avatarTone(name) {
  const text = String(name || "");
  let total = 0;
  for (let index = 0; index < text.length; index += 1) total += text.charCodeAt(index);
  return TONES[total % TONES.length];
}

export function uid(prefix) {
  return (
    (prefix || "id") +
    "-" +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 6)
  );
}

export function todayISO() {
  const now = new Date();
  return (
    now.getFullYear() +
    "-" +
    String(now.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(now.getDate()).padStart(2, "0")
  );
}

/* Status pill labels, shared with the sections still on the legacy scripts. */
const STATUS_LABELS = {
  pending: "Pending",
  review: "In review",
  approved: "Approved",
  waitlisted: "Waitlisted",
  declined: "Declined",
  active: "Active",
  scholarship: "Scholarship",
  "on leave": "On leave",
  published: "Published",
  draft: "Draft",
  awarded: "Awarded",
  received: "Received"
};

export function statusLabel(status) {
  return STATUS_LABELS[status] || status;
}

function csvCell(value) {
  const text = String(value === null || value === undefined ? "" : value);
  return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function download(filename, text) {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function csv(filename, rows) {
  download(filename, rows.map((row) => row.map(csvCell).join(",")).join("\n"));
}

/* The dashboard shows one toast element (in the admin layout) for every page,
   so this stays a DOM call rather than component state. */
let toastTimer = null;

export function toast(message) {
  const node = document.getElementById("toast");
  if (!node || !message) return;
  node.textContent = message;
  node.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => node.classList.remove("is-visible"), 3400);
}
