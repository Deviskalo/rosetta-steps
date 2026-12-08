"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { donationTotals, donations as donationsStore } from "../../lib/admin/store";
import { csv, dateLabel, money, number, todayISO, toast, uid } from "../../lib/admin/format";
import { PersonCell, useModalLock } from "./bits";

const GOAL = 6000;

const CAMPAIGNS = [
  { key: "all", label: "All campaigns" },
  { key: "Scholarships", label: "Scholarships" },
  { key: "Library & books", label: "Library" },
  { key: "School meals", label: "Meals" },
  { key: "General fund", label: "General" }
];

const EMPTY_FORM = {
  donor: "",
  amount: "",
  date: "",
  campaign: "General fund",
  method: "Bank transfer",
  email: "",
  note: ""
};

function monthKey(iso) {
  return String(iso).slice(0, 7);
}

function monthLabel(key) {
  const date = new Date(key + "-01T12:00:00");
  return isNaN(date.getTime())
    ? key
    : date.toLocaleString("en-US", { month: "long", year: "numeric" });
}

function currentMonth() {
  return monthKey(todayISO());
}

function newestFirst(rows) {
  return rows.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
}

/* The donation ledger, in React. Same shape as the other ported sections: the
   gifts come from lib/admin/store.js (the legacy rosetta-admin-donations key),
   the figures come from donationTotals(), and logging or deleting a gift writes
   back through that one list. */
export default function DonationsSection() {
  const list = useSyncExternalStore(
    donationsStore.subscribe,
    donationsStore.getSnapshot,
    donationsStore.getServerSnapshot
  );

  const [campaign, setCampaign] = useState("all");
  const [month, setMonth] = useState("all");
  const [term, setTerm] = useState("");

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  const donorRef = useRef(null);
  const amountRef = useRef(null);

  const rows = useMemo(() => {
    const needle = term.toLowerCase();
    return newestFirst(
      list.filter((row) => {
        if (campaign !== "all" && row.campaign !== campaign) return false;
        if (month !== "all" && monthKey(row.date) !== month) return false;
        if (!needle) return true;
        return (
          (row.donor + " " + row.campaign + " " + row.method + " " + row.email)
            .toLowerCase()
            .indexOf(needle) !== -1
        );
      })
    );
  }, [list, campaign, month, term]);

  const totals = useMemo(() => donationTotals(list), [list]);

  const months = useMemo(() => {
    const found = {};
    list.forEach((row) => {
      found[monthKey(row.date)] = true;
    });
    return Object.keys(found).sort().reverse();
  }, [list]);

  const thisMonth = currentMonth();
  const raised = totals.byMonth[thisMonth] || 0;
  const gifts = list.filter((row) => monthKey(row.date) === thisMonth).length;
  const percent = Math.min(100, Math.round((raised / GOAL) * 100));
  const viewTotal = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0);

  const stats = [
    ["This month", money(raised), gifts + " gifts \u00b7 goal " + money(GOAL)],
    ["Year to date", money(totals.total), number(totals.count) + " gifts recorded"],
    ["Average gift", money(totals.average), "largest " + money(totals.largest)],
    ["Campaigns", String(Object.keys(totals.byCampaign).length), "funds receiving gifts"]
  ];

  /* The search box belongs to the dashboard shell, which is still plain markup
     shared by every admin page. */
  useEffect(() => {
    const input = document.getElementById("adminSearch");
    if (!input) return undefined;
    const onInput = () => setTerm(input.value.trim());
    input.addEventListener("input", onInput);
    return () => input.removeEventListener("input", onInput);
  }, []);

  useModalLock(open, () => setOpen(false), donorRef);

  function field(key, value) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function openForm() {
    setForm({ ...EMPTY_FORM, date: todayISO() });
    setError("");
    setOpen(true);
  }

  function submit(event) {
    event.preventDefault();
    const donor = form.donor.trim();
    const amount = Number(form.amount);

    if (!donor) {
      setError("Add the name of the person or organisation giving.");
      if (donorRef.current) donorRef.current.focus();
      return;
    }
    if (!amount || amount <= 0) {
      setError("Enter an amount greater than zero.");
      if (amountRef.current) amountRef.current.focus();
      return;
    }
    setError("");

    const saved = donationsStore.prepend({
      id: uid("don"),
      date: form.date || todayISO(),
      donor,
      email: form.email.trim(),
      campaign: form.campaign,
      amount,
      method: form.method,
      note: form.note.trim(),
      status: "Received"
    });

    if (!saved) {
      toast("This browser is out of space, so the gift wasn't saved.");
      return;
    }
    setOpen(false);
    toast(money(amount) + " from " + donor + " recorded.");
  }

  function remove(row) {
    if (!window.confirm("Delete the " + money(row.amount) + " gift from " + row.donor + "?")) {
      return;
    }
    donationsStore.replace(list.filter((item) => item.id !== row.id));
    toast("Donation removed from the ledger.");
  }

  function exportCsv() {
    const out = [["Date", "Donor", "Email", "Campaign", "Method", "Amount"]];
    rows.forEach((row) => {
      out.push([row.date, row.donor, row.email, row.campaign, row.method, row.amount]);
    });
    csv("rosetta-donations.csv", out);
    toast("Donation ledger exported as a spreadsheet.");
  }

  return (
    <>
      <section className="card">
        <div className="section-intro">
          <div>
            <h2>Donations ledger</h2>
            <p id="donationFiltered">
              {rows.length ? money(viewTotal) + " in this view" : "Nothing in this view"}
            </p>
          </div>
          <div className="bar-actions">
            <button type="button" className="btn-admin btn-admin--line" id="exportDonationsBtn" onClick={exportCsv}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11m0 0 4-4m-4 4-4-4" /><path d="M5 19h14" /></svg>
              Export CSV
            </button>
            <button type="button" className="btn-admin btn-admin--pink" id="logDonationBtn" onClick={openForm}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              Log a donation
            </button>
          </div>
        </div>
        <ul className="mini-stats" id="donationStats">
          {stats.map((item) => (
            <li key={item[0]}>
              <span>{item[0]}</span>
              <strong>{item[1]}</strong>
              <small>{item[2]}</small>
            </li>
          ))}
        </ul>
        <div className="goal" id="donationGoal" style={{ marginTop: 16 }}>
          <div className="goal-top">
            <span>{monthLabel(thisMonth)} goal</span>
            <strong>
              {money(raised)} <small>of {money(GOAL)}</small>
            </strong>
          </div>
          <div
            className="goal-bar"
            role="img"
            aria-label={percent + "% of the monthly goal reached"}
          >
            <i style={{ "--p": percent + "%" }}></i>
          </div>
          <p className="goal-note">
            <strong>{percent}%</strong> reached · {money(Math.max(0, GOAL - raised))} to go
          </p>
        </div>
      </section>

      <section className="card table-card">
        <div className="card-head">
          <div>
            <h2>Every gift</h2>
            <p>Newest first. Thank donors and keep the ledger tidy.</p>
          </div>
          <div className="bar-actions">
            <label className="sr-only" htmlFor="donationMonth">Month</label>
            <select
              id="donationMonth"
              className="select-mini"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
            >
              <option value="all">All months</option>
              {months.map((key) => (
                <option key={key} value={key}>{monthLabel(key)}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="filter-row" style={{ paddingBottom: 10 }}>
          <div className="chips" role="group" aria-label="Filter by campaign">
            {CAMPAIGNS.map((option) => (
              <button
                key={option.key}
                type="button"
                className={"chip" + (campaign === option.key ? " is-active" : "")}
                data-donation-campaign={option.key}
                aria-pressed={campaign === option.key}
                onClick={() => setCampaign(option.key)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Donor</th>
                <th scope="col">Campaign</th>
                <th scope="col">Method</th>
                <th scope="col">Date</th>
                <th scope="col">Amount</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody id="donationRows">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <PersonCell name={row.donor} sub={row.email || "No email on file"} />
                  </td>
                  <td>{row.campaign}</td>
                  <td>{row.method}</td>
                  <td>{dateLabel(row.date, "long")}</td>
                  <td className="amount">{money(row.amount)}</td>
                  <td>
                    <span className="row-actions">
                      <button
                        type="button"
                        className="row-action"
                        data-donation-thanks={row.id}
                        onClick={() =>
                          toast("A thank-you note would be sent by email once the site has a backend.")
                        }
                      >
                        Thank
                      </button>
                      <button
                        type="button"
                        className="row-action row-action--danger"
                        data-donation-delete={row.id}
                        onClick={() => remove(row)}
                      >
                        Delete
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="table-empty" id="donationEmpty" hidden={rows.length !== 0}>
          No donations in this view.
        </p>
        <div className="table-foot">
          <span>
            Showing <strong id="donationShown">{rows.length}</strong> of{" "}
            <strong id="donationTotal">{list.length}</strong> gifts
          </span>
          <span className="form-note">Amounts are in US dollars.</span>
        </div>
      </section>

      <div className="admin-modal" id="donationModal" hidden={!open}>
        <div className="admin-modal__card" role="dialog" aria-modal="true" aria-labelledby="donationTitle">
          <div className="admin-modal__head">
            <div>
              <p className="modal-kicker">Donations</p>
              <h2 id="donationTitle">Log a donation</h2>
            </div>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setOpen(false)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </div>
          <form id="donationForm" noValidate onSubmit={submit}>
            <div className="modal-body">
              <p className="form-error" id="donationError" role="alert" hidden={!error}>{error}</p>
              <div className="form-grid form-grid--full">
                <label className="form-field form-field--wide" htmlFor="donDonor">
                  <span>Donor</span>
                  <input
                    id="donDonor"
                    ref={donorRef}
                    type="text"
                    maxLength={80}
                    placeholder="Name, family or organisation"
                    autoComplete="off"
                    required
                    value={form.donor}
                    onChange={(event) => field("donor", event.target.value)}
                  />
                </label>
                <label className="form-field" htmlFor="donAmount">
                  <span>Amount (US$)</span>
                  <input
                    id="donAmount"
                    ref={amountRef}
                    type="number"
                    min={1}
                    step="0.01"
                    placeholder={250}
                    required
                    value={form.amount}
                    onChange={(event) => field("amount", event.target.value)}
                  />
                </label>
                <label className="form-field" htmlFor="donDate">
                  <span>Date received</span>
                  <input
                    id="donDate"
                    type="date"
                    required
                    value={form.date}
                    onChange={(event) => field("date", event.target.value)}
                  />
                </label>
                <label className="form-field" htmlFor="donCampaign">
                  <span>Campaign</span>
                  <select
                    id="donCampaign"
                    value={form.campaign}
                    onChange={(event) => field("campaign", event.target.value)}
                  >
                    <option>General fund</option>
                    <option>Scholarships</option>
                    <option>Library &amp; books</option>
                    <option>School meals</option>
                  </select>
                </label>
                <label className="form-field" htmlFor="donMethod">
                  <span>Method</span>
                  <select
                    id="donMethod"
                    value={form.method}
                    onChange={(event) => field("method", event.target.value)}
                  >
                    <option>Bank transfer</option>
                    <option>Mobile money</option>
                    <option>Card</option>
                    <option>Cash</option>
                    <option>Cheque</option>
                  </select>
                </label>
                <label className="form-field form-field--wide" htmlFor="donEmail">
                  <span>Email <small>for the thank-you note</small></span>
                  <input
                    id="donEmail"
                    type="email"
                    maxLength={80}
                    placeholder="donor@example.com"
                    value={form.email}
                    onChange={(event) => field("email", event.target.value)}
                  />
                </label>
                <label className="form-field form-field--wide" htmlFor="donNote">
                  <span>Note <small>optional</small></span>
                  <textarea
                    id="donNote"
                    rows={2}
                    maxLength={240}
                    placeholder="Designated for the reading corner, pledged monthly…"
                    value={form.note}
                    onChange={(event) => field("note", event.target.value)}
                  />
                </label>
              </div>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn-admin btn-admin--line" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-admin btn-admin--pink">Record donation</button>
            </div>
          </form>
        </div>
      </div>

      <p className="template-note">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx={12} cy={12} r={9} /><path d="M12 8h.01M11 12h1v4h1" /></svg>
        The ledger is sample data saved in this browser. A real donation page would record gifts automatically through a payment provider and the backend.
      </p>
    </>
  );
}
