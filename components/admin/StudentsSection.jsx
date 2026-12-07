"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { GRADE_OPTIONS, students as studentsStore } from "../../lib/admin/store";
import {
  avatarTone,
  csv,
  dateLabel,
  initials,
  number,
  statusLabel,
  todayISO,
  toast,
  uid
} from "../../lib/admin/format";

const PER_PAGE = 12;

const VIEWS = [
  { key: "all", label: "Everyone" },
  { key: "scholarship", label: "On scholarship" },
  { key: "fees", label: "Fees due" },
  { key: "left", label: "On leave" }
];

const FEES_OPTIONS = ["Paid", "Partial", "Overdue"];

const EMPTY_FORM = {
  id: "",
  name: "",
  grade: "Nursery",
  guardian: "",
  phone: "",
  fees: "Paid",
  status: "active",
  scholarship: false,
  notes: ""
};

function Avatar({ name }) {
  return <span className={"avatar avatar--" + avatarTone(name)}>{initials(name)}</span>;
}

function PersonCell({ name, sub }) {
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

function StatusPill({ status }) {
  return <span className={"status status--" + status}>{statusLabel(status)}</span>;
}

/* The student register, in React. This is the first dashboard section off the
   plain scripts: filters, paging, the add/edit dialog, archiving and the CSV
   export all live here now, and the data goes through lib/admin/store.js. */
export default function StudentsSection() {
  const list = useSyncExternalStore(
    studentsStore.subscribe,
    studentsStore.getSnapshot,
    studentsStore.getServerSnapshot
  );

  const [grade, setGrade] = useState("all");
  const [view, setView] = useState("all");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const nameRef = useRef(null);
  const guardianRef = useRef(null);
  const modalRef = useRef(null);

  /* The search box belongs to the dashboard shell, which is still plain React
     markup shared by every admin page. */
  useEffect(() => {
    const input = document.getElementById("adminSearch");
    if (!input) return undefined;
    const onInput = () => {
      setTerm(input.value.trim());
      setPage(1);
    };
    input.addEventListener("input", onInput);
    return () => input.removeEventListener("input", onInput);
  }, []);

  /* The sidebar's count is plain markup shared with the sections still on the
     legacy scripts, so it is kept in step from here the way they do it. */
  useEffect(() => {
    const badge = document.getElementById("studentCountBadge");
    if (badge) badge.textContent = String(list.length);
  }, [list.length]);

  useEffect(() => {
    if (!open) return undefined;
    document.body.classList.add("modal-open");
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const timer = window.setTimeout(() => {
      if (nameRef.current) nameRef.current.focus({ preventScroll: true });
    }, 40);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
      if (!document.querySelector(".admin-modal:not([hidden])")) {
        document.body.classList.remove("modal-open");
      }
    };
  }, [open]);

  const rows = useMemo(() => {
    const needle = term.toLowerCase();
    return list.filter((student) => {
      if (grade !== "all" && student.grade !== grade) return false;
      if (view === "scholarship" && !student.scholarship) return false;
      if (view === "fees" && student.fees === "Paid") return false;
      if (view === "left" && !student.archived) return false;
      if (view === "active" && student.archived) return false;
      if (!needle) return true;
      const haystack = (
        student.name +
        " " +
        student.guardian +
        " " +
        student.grade +
        " " +
        student.phone
      ).toLowerCase();
      return haystack.indexOf(needle) !== -1;
    });
  }, [list, grade, view, term]);

  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * PER_PAGE;
  const slice = rows.slice(start, start + PER_PAGE);

  const active = list.filter((student) => !student.archived);
  const scholarship = active.filter((student) => student.scholarship).length;
  const due = active.filter((student) => student.fees !== "Paid").length;
  const girls = active.filter((student) => student.gender === "Girl").length;
  const girlsPercent = active.length ? Math.round((girls / active.length) * 100) : 0;

  const stats = [
    ["Enrolled", number(active.length), "children on the register"],
    ["On scholarship", number(scholarship), "funded by sponsors"],
    ["Fees outstanding", number(due), "families to follow up"],
    ["Girls", girlsPercent + "%", "of the register"]
  ];

  function openEditor(student) {
    setError("");
    setForm(
      student
        ? {
            id: student.id,
            name: student.name,
            grade: student.grade,
            guardian: student.guardian,
            phone: student.phone,
            fees: student.fees,
            status: student.archived ? "archived" : "active",
            scholarship: Boolean(student.scholarship),
            notes: student.notes || ""
          }
        : EMPTY_FORM
    );
    setOpen(true);
  }

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function submit(event) {
    event.preventDefault();
    const name = form.name.trim();
    const guardian = form.guardian.trim();

    if (name.length < 3) {
      setError("Enter the child's full name.");
      if (nameRef.current) nameRef.current.focus();
      return;
    }
    if (!guardian) {
      setError("Add a guardian so the office knows who to call.");
      if (guardianRef.current) guardianRef.current.focus();
      return;
    }
    setError("");

    const existing = form.id ? list.find((student) => student.id === form.id) : null;
    const record = {
      id: form.id || uid("stu"),
      name,
      grade: form.grade,
      guardian,
      phone: form.phone.trim() || "—",
      gender: existing ? existing.gender : "Girl",
      status: existing ? existing.status : "Active",
      scholarship: form.scholarship,
      fees: form.fees,
      since: existing ? existing.since : todayISO(),
      archived: form.status === "archived",
      notes: form.notes.trim()
    };

    const saved = form.id
      ? studentsStore.update(form.id, record)
      : studentsStore.prepend(record);

    if (!saved) toast("This browser is out of space, so the change wasn't saved.");
    setOpen(false);
    setPage(1);
    toast(form.id ? "Student record updated." : name + " was added to the register.");
  }

  function toggleArchive(student) {
    const saved = studentsStore.update(student.id, { archived: !student.archived });
    if (!saved) toast("This browser is out of space, so the change wasn't saved.");
    else toast("Student record updated.");
  }

  function exportCsv() {
    const table = [["Student", "Grade", "Guardian", "Phone", "Status", "Fees", "Joined"]];
    rows.forEach((student) => {
      table.push([
        student.name,
        student.grade,
        student.guardian,
        student.phone,
        student.archived ? "On leave" : student.scholarship ? "Scholarship" : "Active",
        student.fees,
        student.since
      ]);
    });
    csv("rosetta-students.csv", table);
    toast("Student register exported as a spreadsheet.");
  }

  return (
    <>
      <section className="card">
        <div className="section-intro">
          <div>
            <h2>Student register</h2>
            <p>{number(rows.length)} of {number(list.length)} records shown</p>
          </div>
          <div className="bar-actions">
            <button type="button" className="btn-admin btn-admin--line" onClick={exportCsv}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11m0 0 4-4m-4 4-4-4" /><path d="M5 19h14" /></svg>
              Export CSV
            </button>
            <button type="button" className="btn-admin btn-admin--pink" onClick={() => openEditor(null)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              Add student
            </button>
          </div>
        </div>
        <ul className="mini-stats">
          {stats.map(([label, value, note]) => (
            <li key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <small>{note}</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="card table-card">
        <div className="card-head">
          <div><h2>Everyone enrolled</h2><p>Filter by class, then edit a record or archive a leaver.</p></div>
          <div className="chips" role="group" aria-label="Filter by grade">
            {["all"].concat(GRADE_OPTIONS).map((option) => (
              <button
                key={option}
                type="button"
                className={"chip" + (grade === option ? " is-active" : "")}
                aria-pressed={grade === option}
                onClick={() => {
                  setGrade(option);
                  setPage(1);
                }}
              >
                {option === "all" ? "All grades" : option}
              </button>
            ))}
          </div>
        </div>
        <div className="filter-row" style={{ paddingBottom: 10 }}>
          <div className="chips" role="group" aria-label="Filter by status">
            {VIEWS.map((option) => (
              <button
                key={option.key}
                type="button"
                className={"chip" + (view === option.key ? " is-active" : "")}
                aria-pressed={view === option.key}
                onClick={() => {
                  setView(option.key);
                  setPage(1);
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th scope="col">Student</th><th scope="col">Grade</th><th scope="col">Guardian</th><th scope="col">Fees</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {slice.map((student) => (
                <tr key={student.id} data-id={student.id}>
                  <td>
                    <PersonCell
                      name={student.name}
                      sub={student.gender + " · joined " + dateLabel(student.since, "long")}
                    />
                  </td>
                  <td>{student.grade}</td>
                  <td><PersonCell name={student.guardian} sub={student.phone} /></td>
                  <td><span className={"fee fee--" + student.fees.toLowerCase()}>{student.fees}</span></td>
                  <td>
                    <StatusPill
                      status={
                        student.archived
                          ? "on leave"
                          : student.scholarship
                            ? "scholarship"
                            : "active"
                      }
                    />
                  </td>
                  <td>
                    <span className="row-actions">
                      <button type="button" className="row-action" onClick={() => openEditor(student)}>Edit</button>
                      <button
                        type="button"
                        className={"row-action" + (student.archived ? "" : " row-action--danger")}
                        onClick={() => toggleArchive(student)}
                      >
                        {student.archived ? "Restore" : "Archive"}
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="table-empty" hidden={slice.length !== 0}>
          {term ? "No students match “" + term + "”." : "No students match these filters."}
        </p>
        <div className="table-foot">
          <span>Showing <strong>{slice.length}</strong> of <strong>{rows.length}</strong> students</span>
          <div className="pager">
            <button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span>Page {currentPage} of {pages}</span>
            <button type="button" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </div>
      </section>

      <div
        className="admin-modal"
        id="studentModal"
        ref={modalRef}
        hidden={!open}
        onClick={(event) => {
          if (event.target === modalRef.current) setOpen(false);
        }}
      >
        <div className="admin-modal__card" role="dialog" aria-modal="true" aria-labelledby="studentModalTitle">
          <div className="admin-modal__head">
            <div><p className="modal-kicker">Student register</p><h2 id="studentModalTitle">{form.id ? "Edit student" : "Add a student"}</h2></div>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setOpen(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
          </div>
          <form id="studentForm" noValidate onSubmit={submit}>
            <div className="modal-body">
              <p className="form-error" id="studentModalError" role="alert" hidden={!error}>{error}</p>
              <div className="form-grid form-grid--full">
                <label className="form-field form-field--wide" htmlFor="stuName">
                  <span>Child's full name</span>
                  <input
                    id="stuName"
                    ref={nameRef}
                    type="text"
                    maxLength={60}
                    autoComplete="off"
                    required
                    value={form.name}
                    onChange={(event) => change("name", event.target.value)}
                  />
                </label>
                <label className="form-field" htmlFor="stuGrade">
                  <span>Class</span>
                  <select id="stuGrade" value={form.grade} onChange={(event) => change("grade", event.target.value)}>
                    {GRADE_OPTIONS.map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>
                <label className="form-field" htmlFor="stuFees">
                  <span>Fees</span>
                  <select id="stuFees" value={form.fees} onChange={(event) => change("fees", event.target.value)}>
                    {FEES_OPTIONS.map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>
                <label className="form-field" htmlFor="stuGuardian">
                  <span>Guardian</span>
                  <input
                    id="stuGuardian"
                    ref={guardianRef}
                    type="text"
                    maxLength={60}
                    required
                    value={form.guardian}
                    onChange={(event) => change("guardian", event.target.value)}
                  />
                </label>
                <label className="form-field" htmlFor="stuPhone">
                  <span>Guardian phone</span>
                  <input
                    id="stuPhone"
                    type="tel"
                    maxLength={24}
                    placeholder="+231 77 000 0000"
                    value={form.phone}
                    onChange={(event) => change("phone", event.target.value)}
                  />
                </label>
                <label className="form-field" htmlFor="stuStatus">
                  <span>Enrolment</span>
                  <select id="stuStatus" value={form.status} onChange={(event) => change("status", event.target.value)}>
                    <option value="active">Active</option>
                    <option value="archived">On leave</option>
                  </select>
                </label>
                <span className="check-row" style={{ alignItems: "center" }}>
                  <input
                    type="checkbox"
                    id="stuScholarship"
                    checked={form.scholarship}
                    onChange={(event) => change("scholarship", event.target.checked)}
                  />
                  <span>On a scholarship</span>
                </span>
                <label className="form-field form-field--wide" htmlFor="stuNotes">
                  <span>Notes <small>optional</small></span>
                  <textarea
                    id="stuNotes"
                    rows={3}
                    maxLength={300}
                    value={form.notes}
                    onChange={(event) => change("notes", event.target.value)}
                  />
                </label>
              </div>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn-admin btn-admin--line" onClick={() => setOpen(false)}>Cancel</button>
              <button type="submit" className="btn-admin btn-admin--pink">Save student</button>
            </div>
          </form>
        </div>
      </div>

      <p className="template-note">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx={12} cy={12} r={9} /><path d="M12 8h.01M11 12h1v4h1" /></svg>
        The register is saved in this browser and starts from a realistic sample of 175 children. Real records need the backend, where they can be kept private and shared between staff.
      </p>
    </>
  );
}
