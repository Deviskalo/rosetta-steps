"use client";

import { useEffect, useRef } from "react";
import { avatarTone, initials, statusLabel } from "../../lib/admin/format";

/* Small pieces of markup shared by the dashboard sections that have moved to
   React. They emit the same class strings the stylesheets and the plain
   scripts use, so a ported section and a legacy one look identical. */

export function Avatar({ name, modifier }) {
  return (
    <span className={"avatar avatar--" + avatarTone(name) + (modifier || "")}>
      {initials(name)}
    </span>
  );
}

export function PersonCell({ name, sub }) {
  return (
    <span className="person">
      <Avatar name={name} />
      <span>
        <strong>{name}</strong>
        <small>{sub}</small>
      </span>
    </span>
  );
}

export function StatusPill({ status }) {
  return <span className={"status status--" + status}>{statusLabel(status)}</span>;
}

/* The dialog behaviour the plain scripts had in A.openModal/A.closeModal: lock
   the page behind the dialog, focus the first field, close on Escape. The close
   handler is kept in a ref so an inline arrow does not re-run the effect. */
export function useModalLock(open, close, focusRef) {
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (!open) return undefined;
    document.body.classList.add("modal-open");
    const onKey = (event) => {
      if (event.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    const timer = window.setTimeout(() => {
      if (focusRef && focusRef.current) {
        focusRef.current.focus({ preventScroll: true });
      }
    }, 40);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
      if (!document.querySelector(".admin-modal:not([hidden])")) {
        document.body.classList.remove("modal-open");
      }
    };
  }, [open, focusRef]);
}
