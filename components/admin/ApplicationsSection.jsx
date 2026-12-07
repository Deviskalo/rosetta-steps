"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { applications as applicationsStore } from "../../lib/admin/store";
import { dateLabel, number, timeLabel, toast } from "../../lib/admin/format";
import { Avatar, PersonCell, StatusPill, useModalLock } from "./bits";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "review", label: "In review" },
  { key: "approved", label: "Approved" },
  { key: "waitlisted", label: "Waitlist" }
];

const DECISIONS = {
  approved: "Application approved — the family can be invited for a visit.",
  waitlisted: "Application moved to the waitlist.",
  declined: "Application declined. The note is saved with the record.",
  review: "Marked as in review."
};

/* Applications to review, in React. Same shape as StudentsSection: the records
   come from lib/admin/store.js (the legacy rosetta-admin-applications key), and
   the dialog keeps the office note and the approve/waitlist/decline actions. */
export default function ApplicationsSection() {
  const list = useSyncExternalStore(
    applicationsStore.subscribe,
    applicationsStore.getSnapshot,
    applicationsStore.getServerSnapshot
  );

  const [filter, setFilter] = useState("all");
  const [term, setTerm] = useState("");
  const [openId, setOpenId] = useState(null);
  const [note, setNote] = useState("");

  const noteRef = useRef(null);
  const modalRef = useRef(null);

  const current = openId ? list.find((item) => item.id === openId) || null : null;

  /* The search box belongs to the dashboard shell, which is still plain markup
     shared by every admin page. */
  useEffect(() => {
    const input = document.getElementById("adminSearch");
    if (!input) return undefined;
    const onInput = () => setTerm(input.value.trim());
    input.addEventListener("input", onInput);
    return () => input.removeEventListener("input", onInput);
  }, []);

  useModalLock(Boolean(current), () => setOpenId(null), noteRef);

  const counts = useMemo(() => {
    const result = { all: list.length, pending: 0, review: 0, approved: 0, waitlisted: 0, declined: 0 };
    list.forEach((item) => {
      result[item.status] = (result[item.status] || 0) + 1;
    });
    return result;
  }, [list]);

  const rows = useMemo(() => {
    const needle = term.toLowerCase();
    return list.filter((item) => {
      if (filter !== "all" && item.status !== filter) return false;
      if (!needle) return true;
      return (
        (item.name + " " + item.guardian + " " + item.grade + " " + item.notes)
          .toLowerCase()
          .indexOf(needle) !== -1
      );
    });
  }, [list, filter, term]);

  /* The sidebar's count is plain markup shared with the sections still on the
     legacy scripts: it shows the applications waiting for a first read. */
  useEffect(() => {
    const badge = document.getElementById("applicationCountBadge");
    if (badge) badge.textContent = String(counts.pending + counts.review);
  }, [counts]);

  function open(item) {
    setNote(item.note || "");
    setOpenId(item.id);
  }

  function decide(status) {
    if (!current) return;
    applicationsStore.update(current.id, {
      status,
      decided: status === "approved" || status === "declined"
    });
    toast(DECISIONS[status]);
  }

  function saveNote() {
    if (!current) return;
    const text = note.trim();
    applicationsStore.update(current.id, { note: text });
    toast(text ? "Note saved on the application." : "Note cleared.");
  }

  return (
    <>
      <section className="card">
        <div className="section-intro">
          <div>
            <h2>Applications</h2>
            <p>
              <strong>{number(counts.pending)} need a first read</strong> ·{" "}
              <span>{number(rows.length)}</span> of <strong>{number(list.length)}</strong> in this view
            </p>
          </div>
          <div className="bar-actions">
            <div className="chips" role="group" aria-label="Filter applications">
              {FILTERS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={"chip" + (filter === option.key ? " is-active" : "")}
                  aria-pressed={filter === option.key}
                  onClick={() => setFilter(option.key)}
                >
                  {option.label} <span>{counts[option.key] || 0}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <ul className="mini-stats">
          <li><span>New this week</span><strong>7</strong><small>submitted in the last 7 days</small></li>
          <li><span>Interviewed</span><strong>11</strong><small>families have visited</small></li>
          <li><span>Places left</span><strong>17</strong><small>across all classes</small></li>
          <li><span>Decision time</span><strong>4 days</strong><small>average from form to answer</small></li>
        </ul>
      </section>

      <section className="card table-card">
        <div className="card-head">
          <div><h2>Applications to review</h2><p>Open a family, add an office note, then approve, waitlist or decline.</p></div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th scope="col">Applicant</th><th scope="col">Grade</th><th scope="col">Source</th><th scope="col">Submitted</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id} data-id={item.id}>
                  <td><PersonCell name={item.name} sub={item.guardian} /></td>
                  <td>{item.grade}</td>
                  <td>{item.source}</td>
                  <td>{dateLabel(item.submitted)}, {timeLabel(item.submitted)}</td>
                  <td><StatusPill status={item.status} /></td>
                  <td>
                    <span className="row-actions">
                      <button type="button" className="row-action" onClick={() => open(item)}>Open</button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="table-empty" hidden={rows.length !== 0}>No applications match this view.</p>
        <div className="table-foot">
          <span>Showing <strong>{number(rows.length)}</strong> applications</span>
          <span className="form-note">Decisions are saved in this browser.</span>
        </div>
      </section>

      <div
        className="admin-modal"
        id="appModal"
        ref={modalRef}
        hidden={!current}
        onClick={(event) => {
          if (event.target === modalRef.current) setOpenId(null);
        }}
      >
        {current ? (
          <div className="admin-modal__card admin-modal__card--wide" role="dialog" aria-modal="true" aria-labelledby="appModalName">
            <div className="admin-modal__head">
              <div className="thread-head" style={{ border: 0, padding: 0 }}>
                <Avatar name={current.name} modifier=" avatar--lg" />
                <div className="thread-head-text">
                  <p className="modal-kicker">Application</p>
                  <h2 id="appModalName">{current.name}</h2>
                  <p className="form-note">
                    {current.grade} · applied {dateLabel(current.submitted, "long")}
                  </p>
                </div>
              </div>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setOpenId(null)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
            </div>
            <div className="modal-body">
              <div><StatusPill status={current.status} /></div>
              <dl className="detail-list">
                <div><dt>Guardian</dt><dd>{current.guardian}</dd></div>
                <div><dt>Contact</dt><dd>{current.phone} · {current.email}</dd></div>
                <div><dt>Applying for</dt><dd>{current.grade}</dd></div>
                <div><dt>Heard about us</dt><dd>{current.source}</dd></div>
                <div><dt>Submitted</dt><dd>{dateLabel(current.submitted, "long")}, {timeLabel(current.submitted)}</dd></div>
              </dl>
              <label className="form-field" htmlFor="appNoteInput">
                <span>Office note <small>saved with the application</small></span>
                <textarea
                  id="appNoteInput"
                  ref={noteRef}
                  rows={3}
                  maxLength={400}
                  placeholder="What happened at the interview? What is still missing?"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </label>
              <div><button type="button" className="btn-admin btn-admin--line" onClick={saveNote}>Save note</button></div>
              <p className="form-note">
                {current.decided
                  ? "A decision has been recorded for this family."
                  : "No decision yet — approve, waitlist or decline below."}
              </p>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn-admin btn-admin--line" onClick={() => decide("review")}>Move to review</button>
              <button type="button" className="btn-admin btn-admin--soft" onClick={() => decide("waitlisted")}>Waitlist</button>
              <button type="button" className="btn-admin btn-admin--danger" onClick={() => decide("declined")}>Decline</button>
              <button type="button" className="btn-admin btn-admin--pink" onClick={() => decide("approved")}>Approve</button>
            </div>
          </div>
        ) : null}
      </div>

      <p className="template-note">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx={12} cy={12} r={9} /><path d="M12 8h.01M11 12h1v4h1" /></svg>
        Applications and decisions are kept in this browser. The family is not emailed from here — sending an answer needs the backend.
      </p>
    </>
  );
}
