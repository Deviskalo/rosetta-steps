"use client";

import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { asset } from "../../lib/asset";
import { messages as messagesStore } from "../../lib/admin/store";
import { dateLabel, number, timeLabel, toast } from "../../lib/admin/format";
import { Avatar } from "./bits";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "starred", label: "Starred" },
  { key: "archived", label: "Archived" }
];

/* The legacy page kept one blank line between paragraphs and a single newline
   inside them as a line break in the bubble. */
function BubbleText({ text }) {
  return (
    <div className="bubble-text">
      {String(text || "")
        .split(/\n{2,}/)
        .map((paragraph, index) => (
          <p key={index}>
            {paragraph.split("\n").map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 ? <br /> : null}
                {line}
              </Fragment>
            ))}
          </p>
        ))}
    </div>
  );
}

function inView(item, filter) {
  if (filter === "unread") return Boolean(item.unread && !item.archived);
  if (filter === "starred") return Boolean(item.starred && !item.archived);
  if (filter === "archived") return Boolean(item.archived);
  return !item.archived;
}

/* The inbox, in React. Same shape as StudentsSection and ApplicationsSection:
   the conversations come from lib/admin/store.js (the legacy
   rosetta-admin-messages key), and reading, starring, archiving, deleting and
   replying all write back through that one list. */
export default function MessagesSection() {
  const list = useSyncExternalStore(
    messagesStore.subscribe,
    messagesStore.getSnapshot,
    messagesStore.getServerSnapshot
  );

  const [filter, setFilter] = useState("all");
  const [term, setTerm] = useState("");
  const [openId, setOpenId] = useState(null);
  const [reply, setReply] = useState("");

  const replyRef = useRef(null);
  const threadRef = useRef(null);

  const current = openId ? list.find((item) => item.id === openId) || null : null;

  const unread = useMemo(
    () => list.filter((item) => item.unread && !item.archived).length,
    [list]
  );

  const rows = useMemo(() => {
    return list
      .filter((item) => inView(item, filter))
      .filter((item) => {
        if (!term) return true;
        return (
          (item.name + " " + item.subject + " " + item.body)
            .toLowerCase()
            .indexOf(term) !== -1
        );
      })
      .slice()
      .sort((a, b) => (a.received < b.received ? 1 : -1));
  }, [list, filter, term]);

  /* The search box belongs to the dashboard shell, which is still plain markup
     shared by every admin page. */
  useEffect(() => {
    const input = document.getElementById("adminSearch");
    if (!input) return undefined;
    const onInput = () => setTerm(input.value.trim().toLowerCase());
    input.addEventListener("input", onInput);
    return () => input.removeEventListener("input", onInput);
  }, []);

  /* The sidebar's dot is plain markup shared with the sections still on the
     legacy scripts. */
  useEffect(() => {
    const dot = document.getElementById("messageDot");
    if (!dot) return;
    dot.hidden = unread === 0;
    dot.setAttribute("aria-label", unread + " unread messages");
  }, [unread]);

  function open(item) {
    setOpenId(item.id);
    setReply("");
    if (item.unread) messagesStore.update(item.id, { unread: false });
  }

  function toggleStar() {
    if (!current) return;
    messagesStore.update(current.id, { starred: !current.starred });
  }

  function toggleArchive() {
    if (!current) return;
    const archived = !current.archived;
    messagesStore.update(current.id, { archived });
    toast(archived ? "Message archived." : "Message moved back to the inbox.");
    setOpenId(null);
  }

  function remove() {
    if (!current) return;
    messagesStore.replace(list.filter((item) => item.id !== current.id));
    setOpenId(null);
    toast("Message deleted from this browser.");
  }

  function markAllRead() {
    messagesStore.replace(
      list.map((item) => (item.unread ? { ...item, unread: false } : item))
    );
    toast("All messages marked as read.");
  }

  function sendReply(event) {
    event.preventDefault();
    if (!current) return;
    const text = reply.trim();
    if (!text) {
      if (replyRef.current) replyRef.current.focus();
      return;
    }
    const saved = messagesStore.update(current.id, {
      replies: [
        ...(current.replies || []),
        { at: new Date().toISOString().slice(0, 16), body: text }
      ],
      unread: false
    });
    if (!saved) {
      toast("This browser is out of space, so the reply wasn't saved.");
      return;
    }
    setReply("");
    toast("Reply saved to this thread in this browser.");
    window.setTimeout(() => {
      const node = threadRef.current;
      if (node) node.scrollTop = node.scrollHeight;
    }, 0);
  }

  return (
    <>
      <section className="card">
        <div className="section-intro">
          <div>
            <h2>Inbox</h2>
            <p>
              <strong>{number(unread)}</strong> unread ·{" "}
              <strong>{number(list.length)}</strong> conversations · messages from the contact form and staff.
            </p>
          </div>
          <a className="btn-admin btn-admin--line" href={asset("/contact")} target="_blank" rel="noopener">
            Open contact page
          </a>
        </div>
      </section>

      <section className={"inbox" + (current ? " is-reading" : "")} id="inbox">
        <aside className="card inbox-list" aria-label="Messages">
          <div className="inbox-tools">
            <div className="chips" role="group" aria-label="Filter messages">
              {FILTERS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={"chip" + (filter === option.key ? " is-active" : "")}
                  aria-pressed={filter === option.key}
                  onClick={() => setFilter(option.key)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <button type="button" className="row-action" id="markAllRead" onClick={markAllRead}>Mark all read</button>
          </div>
          <ul className="thread-list" id="threadList">
            {rows.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={
                    "thread" +
                    (item.unread ? " is-unread" : "") +
                    (openId === item.id ? " is-open" : "")
                  }
                  data-thread={item.id}
                  onClick={() => open(item)}
                >
                  <Avatar name={item.name} modifier=" avatar--sm" />
                  <span className="thread-copy">
                    <span className="thread-top">
                      <strong>{item.name}</strong>
                      <small>{dateLabel(item.received)}</small>
                    </span>
                    <span className="thread-subject">{item.subject}</span>
                    <span className="thread-preview">{item.preview}</span>
                  </span>
                  {item.starred ? <span className="thread-flag" aria-label="Starred">★</span> : null}
                  {item.unread ? <span className="thread-dot" aria-label="Unread"></span> : null}
                </button>
              </li>
            ))}
          </ul>
          <p className="inbox-list__empty" id="threadListEmpty" hidden={rows.length !== 0}>
            No messages in this view.
          </p>
        </aside>

        <article className={"card inbox-read" + (current ? " has-thread" : "")} id="threadPane" aria-live="polite">
          <div className="inbox-empty" id="threadEmpty" hidden={Boolean(current)}>
            <span className="inbox-empty__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12h5" /></svg></span>
            <strong>Choose a conversation</strong>
            <p>Pick a message on the left to read it here. Replies, stars and archives are saved in this browser.</p>
          </div>
          <div className="thread-body" id="threadBody" hidden={!current}>
            {current ? (
              <>
                <div className="thread-head">
                  <button type="button" className="icon-btn thread-back" id="threadBack" aria-label="Back to the message list" onClick={() => setOpenId(null)}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6 9 12l6 6" /></svg>
                  </button>
                  <Avatar name={current.name} />
                  <div className="thread-head-text">
                    <strong>{current.name}</strong>
                    <small>{current.email}</small>
                  </div>
                  <div className="thread-head-actions">
                    <button
                      type="button"
                      className={"icon-btn" + (current.starred ? " is-on" : "")}
                      id="threadStar"
                      aria-pressed={Boolean(current.starred)}
                      aria-label={current.starred ? "Remove star" : "Star this message"}
                      title="Star"
                      onClick={toggleStar}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 4 2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8z" /></svg>
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      id="threadArchive"
                      aria-label={current.archived ? "Move back to the inbox" : "Archive this message"}
                      title={current.archived ? "Move back to the inbox" : "Archive"}
                      onClick={toggleArchive}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x={3} y={4} width={18} height={5} rx="1.6" /><path d="M5 9v10h14V9M10 13h4" /></svg>
                    </button>
                    <button type="button" className="icon-btn" id="threadDelete" aria-label="Delete this message" title="Delete" onClick={remove}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
                    </button>
                  </div>
                </div>
                <h2 className="thread-title">{current.subject}</h2>
                <p className="thread-date">{dateLabel(current.received, "long")} · {timeLabel(current.received)}</p>
                <div className="thread-messages" id="threadMessages" ref={threadRef}>
                  <div className="bubble">
                    <header>
                      <strong>{current.name}</strong>
                      <small>{dateLabel(current.received)}, {timeLabel(current.received)}</small>
                    </header>
                    <BubbleText text={current.body} />
                  </div>
                  {(current.replies || []).map((item, index) => (
                    <div className="bubble bubble--me" key={index}>
                      <header>
                        <strong>You</strong>
                        <small>{dateLabel(item.at)}, {timeLabel(item.at)}</small>
                      </header>
                      <BubbleText text={item.body} />
                    </div>
                  ))}
                </div>
                <form className="reply" id="replyForm" onSubmit={sendReply}>
                  <label className="sr-only" htmlFor="replyText">Your reply</label>
                  <textarea
                    id="replyText"
                    ref={replyRef}
                    placeholder="Write a reply…"
                    required
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                  />
                  <div className="reply-row">
                    <span className="reply-hint">Saved to this thread in this browser — no email is sent.</span>
                    <button type="submit" className="btn-admin btn-admin--pink">Send reply</button>
                  </div>
                </form>
              </>
            ) : null}
          </div>
        </article>
      </section>

      <p className="template-note">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx={12} cy={12} r={9} /><path d="M12 8h.01M11 12h1v4h1" /></svg>
        Twelve sample conversations are included. Reading, starring, archiving and replying all work here and are remembered in this browser; real email delivery needs the backend.
      </p>
    </>
  );
}
