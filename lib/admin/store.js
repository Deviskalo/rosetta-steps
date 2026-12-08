/* Data layer for the React parts of the admin.
   Records live in the same localStorage keys as the plain-script layer that
   still drives the sections not yet ported (public/assets/js/admin-store.js),
   so a change made in either place is seen by both. When the last section moves
   to React this module becomes the only one and the legacy copy can go.

   The seed mirrors seedStudents() in admin-store.js; the two must produce the
   same 175 records so a browser seeded by either layer shows one register. */

const PREFIX = "rosetta-admin-";

export function read(name, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + name);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (error) {
    return fallback;
  }
}

export function write(name, value) {
  try {
    window.localStorage.setItem(PREFIX + name, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

const FIRST = [
  "Martha", "Joseph", "Abigail", "Prince", "Fatu", "Emmanuel", "Grace",
  "Moses", "Kumba", "Isaac", "Hawa", "Samuel", "Esther", "Daniel",
  "Mariama", "Abraham", "Comfort", "Elijah", "Janet", "Peter", "Musu",
  "Josephine", "Alfred", "Rebecca", "Sia", "Morris", "Kadiatu", "Bendu",
  "Tenneh", "Varney", "Gifty", "Augustine", "Mabel", "Sorie", "Aminata",
  "Lawrence", "Yatta", "Chernor", "Alusine", "Maima"
];

const LAST = [
  "Kollie", "Toe", "Beyan", "Nyan", "Sumo", "Doe", "Kamara", "Kpadeh",
  "Johnson", "Williams", "Sesay", "Bangura", "Fofana", "Kanneh", "Blamo",
  "Nyema", "Dolo", "Gbarbea", "Tamba", "Massaley", "Kromah", "Sheriff",
  "Cole", "Vah", "Wesseh"
];

const GRADES = [
  { name: "Nursery", count: 42 },
  { name: "Kindergarten", count: 28 },
  { name: "Grade 1", count: 26 },
  { name: "Grade 2", count: 22 },
  { name: "Grade 3", count: 20 },
  { name: "Grade 4", count: 18 },
  { name: "Grade 5", count: 12 },
  { name: "Grade 6", count: 7 }
];

const GUARDIANS = [
  "Esther Kollie", "Samuel Toe", "Comfort Beyan", "Grace Nyan",
  "Mariama Sumo", "Janet Doe", "Hawa Kamara", "Joseph Kpadeh",
  "Janet Johnson", "Peter Williams", "Hawa Sesay", "Moses Bangura",
  "Kumba Fofana", "Morris Kanneh", "Rebecca Blamo", "Abraham Nyema"
];

export const GRADE_OPTIONS = GRADES.map((grade) => grade.name);

export function seedStudents() {
  const list = [];
  let index = 0;

  GRADES.forEach((grade) => {
    for (let i = 0; i < grade.count; i += 1) {
      const first = FIRST[index % FIRST.length];
      const last = LAST[(index * 3 + grade.count) % LAST.length];
      const scholarship = index % 9 === 0 || index % 13 === 0;
      const fees =
        index % 7 === 0 ? "Overdue" : index % 3 === 0 ? "Partial" : "Paid";
      const left = index === 174 || index === 168 || index === 155;

      list.push({
        id: "stu-" + String(index + 1).padStart(3, "0"),
        name: first + " " + last,
        grade: grade.name,
        guardian: GUARDIANS[index % GUARDIANS.length],
        phone: "+231 77 " + (400 + (index % 500)) + " " + (1000 + index),
        gender: index % 5 < 3 ? "Girl" : "Boy",
        status: left ? "On leave" : scholarship ? "Scholarship" : "Active",
        fees: left ? "Paid" : fees,
        scholarship,
        since:
          "20" +
          (19 + (index % 6)) +
          "-" +
          String((index % 9) + 1).padStart(2, "0") +
          "-" +
          String((index % 27) + 1).padStart(2, "0"),
        archived: left,
        notes: scholarship
          ? "Sponsored through the Forleh Foundation scholarship fund."
          : ""
      });

      index += 1;
    }
  });

  return list;
}

const APPLICATION_NAMES = [
  "Martha Kollie", "Joseph Toe", "Abigail Beyan", "Prince Nyan",
  "Fatu Sumo", "Emmanuel Doe", "Grace Kamara", "Moses Kpadeh",
  "Kumba Johnson", "Isaac Williams", "Hawa Sesay", "Samuel Bangura",
  "Esther Fofana", "Daniel Kanneh", "Mariama Blamo", "Abraham Nyema",
  "Comfort Dolo", "Elijah Gbarbea", "Janet Tamba", "Peter Massaley",
  "Musu Kromah", "Josephine Sheriff", "Alfred Cole", "Rebecca Vah"
];

const APPLICATION_STATUSES = [
  "pending", "pending", "review", "approved", "pending", "review",
  "approved", "pending", "review", "approved", "pending", "waitlisted",
  "review", "approved", "pending", "declined", "pending", "review",
  "approved", "pending", "review", "waitlisted", "approved", "pending"
];

const APPLICATION_GRADES = [
  "Grade 1", "Grade 3", "Kindergarten", "Grade 2", "Grade 4", "Grade 5",
  "Nursery", "Grade 1", "Grade 2", "Grade 6"
];

const APPLICATION_SOURCES = ["Website form", "Walk-in", "Phone call", "Referral"];

/* Mirrors seedApplications() in admin-store.js record for record, for the same
   reason as the students seed: one browser, one set of records. */
export function seedApplications() {
  return APPLICATION_NAMES.map((name, index) => {
    const day = 20 - (index % 9);
    const status = APPLICATION_STATUSES[index];
    return {
      id: "app-" + String(index + 1).padStart(3, "0"),
      name,
      grade: APPLICATION_GRADES[index % APPLICATION_GRADES.length],
      guardian: GUARDIANS[index % GUARDIANS.length],
      email:
        name.split(" ")[1].toLowerCase() + ".family" + (index + 1) + "@example.com",
      phone: "+231 77 " + (300 + index) + " " + (2100 + index),
      submitted:
        "2026-11-" +
        String(day).padStart(2, "0") +
        "T" +
        String(8 + (index % 8)).padStart(2, "0") +
        ":" +
        String((index * 7) % 60).padStart(2, "0"),
      status,
      source: APPLICATION_SOURCES[index % APPLICATION_SOURCES.length],
      note:
        status === "review"
          ? "Birth certificate received, waiting on the report card from the previous school."
          : status === "declined"
            ? "Family moved out of Bushrod Island before the interview."
            : "",
      decided: status === "approved" || status === "declined"
    };
  });
}

const MESSAGE_PEOPLE = [
  { name: "Forleh Foundation", email: "grants@forleh.org", subject: "Sponsoring two more children next term" },
  { name: "Sarah Blamo", email: "sarah.blamo@example.com", subject: "Space in the after-school literacy class?" },
  { name: "Morris Kanneh", email: "morris.k@example.com", subject: "Thank you for the open day" },
  { name: "Comfort Beyan", email: "comfort.b@example.com", subject: "Abigail's report card" },
  { name: "Rev. Johnetta Freeman", email: "jfreeman@example.com", subject: "Volunteer readers for Term 3" },
  { name: "Bushrod Island Community Clinic", email: "clinic@example.com", subject: "Health screening for Nursery" },
  { name: "Musu Kamara", email: "musu@rosettasteps.org", subject: "Draft story for the newsletter" },
  { name: "Teresa Wilson", email: "teresa@rosettasteps.org", subject: "November reconciliation" },
  { name: "Emmanuel Doe", email: "emmanuel.doe@example.com", subject: "School bus route question" },
  { name: "Liberia Reads", email: "hello@liberiareads.org", subject: "Book donation — 200 titles" },
  { name: "Janet Johnson", email: "janet.j@example.com", subject: "Uniform sizes for Grade 2" },
  { name: "Samuel Toe", email: "samuel.toe@example.com", subject: "Joseph's attendance" }
];

const MESSAGE_BODIES = [
  "Good morning Ama,\n\nWe reviewed our giving plan for the year and would like to sponsor two more children from Term 3. Could you send the profiles and the fee schedule so we can confirm?\n\nWith thanks,\nForleh Foundation",
  "Hello,\n\nMy daughter is in Grade 2 and would love to join the after-school reading club. Is there still space on Tuesdays and Thursdays, and is there a fee?\n\nThank you,\nSarah",
  "Dear Mrs Harris,\n\nThank you for the warm welcome at the open day. My wife and I were both impressed by the reading corner and the way the teachers spoke about the children.\n\nKind regards,\nMorris",
  "Good afternoon,\n\nCould you let me know when Abigail's report card will be ready? I would like to collect it on Friday if that works.\n\nThank you,\nComfort",
  "Dear Ama,\n\nOur congregation would like to send four volunteer readers for Term 3, on Wednesday mornings. They have all completed safeguarding training.\n\nBlessings,\nRev. Freeman",
  "Hello Rosetta Steps,\n\nWe are offering free health screenings for Nursery and Kindergarten children this month. Would the last week of November suit you?\n\nRegards,\nBushrod Island Community Clinic",
  "Ama,\n\nI have finished the draft about the new reading corner. It is on the story desk as a draft — can you give it a read before I publish?\n\nMusu",
  "Hi Ama,\n\nThe November donations are reconciled against the bank statement. Two transfers still show as pending; I will follow up tomorrow.\n\nTeresa",
  "Good morning,\n\nWhich route does the bus take through ELWA? We are moving there in December and want to know if Emmanuel can stay with you.\n\nThanks,\nEmmanuel",
  "Hello,\n\nWe have 200 surplus reading titles suitable for Grades 1–3. Would you like them? We can deliver on a Saturday.\n\nLiberia Reads",
  "Dear office,\n\nJanet needs two new uniforms in size 8 and 10. Can I pay at the office on Monday?\n\nThank you,\nJanet Johnson",
  "Good morning,\n\nJoseph has been absent for two days because of a fever. He will be back on Thursday. Please let his teacher know.\n\nThank you,\nSamuel Toe"
];

const MESSAGE_UNREAD = [true, true, false, false, true, false, false, false, false, false, false, false];
const MESSAGE_STARRED = [true, false, false, false, false, true, false, false, false, true, false, false];
const MESSAGE_ARCHIVED = [false, false, false, false, false, false, false, true, false, false, false, false];

/* Mirrors seedMessages() in admin-store.js record for record. */
export function seedMessages() {
  return MESSAGE_PEOPLE.map((person, index) => {
    const hour = 8 + (index % 9);
    const day = 20 - Math.floor(index / 3);
    return {
      id: "msg-" + String(index + 1).padStart(3, "0"),
      name: person.name,
      email: person.email,
      subject: person.subject,
      preview: MESSAGE_BODIES[index].replace(/\n/g, " ").slice(0, 92),
      body: MESSAGE_BODIES[index],
      received:
        "2026-11-" +
        String(day).padStart(2, "0") +
        "T" +
        String(hour).padStart(2, "0") +
        ":" +
        String((index * 11) % 60).padStart(2, "0"),
      unread: MESSAGE_UNREAD[index],
      starred: MESSAGE_STARRED[index],
      archived: MESSAGE_ARCHIVED[index],
      replies: []
    };
  });
}

/* Mirrors seedDonations() in admin-store.js record for record: same ids, same
   order (newest first), same fields. */
const DONATION_ROWS = [
  ["2026-11-18", "Forleh Foundation", "Scholarships", 2500, "Bank transfer", "grants@forleh.org"],
  ["2026-11-16", "Anonymous", "School meals", 800, "Mobile money", ""],
  ["2026-11-12", "Liberia Reads", "Library & books", 500, "Cheque", "hello@liberiareads.org"],
  ["2026-11-09", "Morris Kanneh", "General fund", 400, "Card", "morris.k@example.com"],
  ["2026-11-05", "Bushrod Island Women's Group", "School meals", 320, "Cash", ""],
  ["2026-11-02", "Sarah Blamo", "Library & books", 300, "Mobile money", "sarah.blamo@example.com"],
  ["2026-10-24", "Forleh Foundation", "Scholarships", 2500, "Bank transfer", "grants@forleh.org"],
  ["2026-10-19", "Emmanuel Kpadeh", "General fund", 1200, "Bank transfer", "e.kpadeh@example.com"],
  ["2026-10-14", "Anonymous", "School meals", 800, "Cash", ""],
  ["2026-10-08", "Monrovia Rotary Club", "Library & books", 500, "Cheque", "club@rotary.example"],
  ["2026-10-03", "Janet Johnson", "General fund", 200, "Mobile money", "janet.j@example.com"],
  ["2026-09-26", "Forleh Foundation", "Scholarships", 2000, "Bank transfer", "grants@forleh.org"],
  ["2026-09-20", "Tenneh Wesseh", "School meals", 1000, "Card", "tenneh.w@example.com"],
  ["2026-09-15", "Anonymous", "General fund", 700, "Cash", ""],
  ["2026-09-09", "Liberia Reads", "Library & books", 400, "Cheque", "hello@liberiareads.org"],
  ["2026-09-04", "Grace Kamara", "Scholarships", 300, "Mobile money", "grace.k@example.com"],
  ["2026-08-22", "Monrovia Rotary Club", "Library & books", 1000, "Cheque", "club@rotary.example"],
  ["2026-08-17", "Anonymous", "School meals", 900, "Bank transfer", ""],
  ["2026-08-11", "Joseph Kpadeh", "General fund", 700, "Card", "joseph.k@example.com"],
  ["2026-08-07", "Bushrod Island Women's Group", "School meals", 600, "Cash", ""],
  ["2026-08-02", "Sarah Blamo", "Scholarships", 400, "Mobile money", "sarah.blamo@example.com"],
  ["2026-08-01", "Morris Kanneh", "General fund", 200, "Card", "morris.k@example.com"],
  ["2026-07-25", "Forleh Foundation", "Scholarships", 1500, "Bank transfer", "grants@forleh.org"],
  ["2026-07-18", "Anonymous", "School meals", 1000, "Cash", ""],
  ["2026-07-12", "Liberia Reads", "Library & books", 800, "Cheque", "hello@liberiareads.org"],
  ["2026-07-06", "Comfort Beyan", "General fund", 500, "Mobile money", "comfort.b@example.com"],
  ["2026-07-01", "Emmanuel Doe", "General fund", 300, "Card", "emmanuel.doe@example.com"],
  ["2026-06-27", "Forleh Foundation", "Scholarships", 1200, "Bank transfer", "grants@forleh.org"],
  ["2026-06-21", "Anonymous", "Library & books", 900, "Cheque", ""],
  ["2026-06-15", "Bushrod Island Women's Group", "School meals", 600, "Cash", ""],
  ["2026-06-08", "Samuel Toe", "General fund", 300, "Mobile money", "samuel.toe@example.com"],
  ["2026-06-02", "Janet Johnson", "General fund", 200, "Card", "janet.j@example.com"]
];

export function seedDonations() {
  return DONATION_ROWS.map((row, index) => ({
    id: "don-" + String(index + 1).padStart(3, "0"),
    date: row[0],
    donor: row[1],
    campaign: row[2],
    amount: row[3],
    method: row[4],
    email: row[5],
    note: "",
    status: "Received"
  }));
}

/* Mirrors donationTotals() in admin-store.js: the dashboard figures are the
   same whichever layer computed them. */
export function donationTotals(rows) {
  const byCampaign = {};
  const byMonth = {};
  let total = 0;
  let largest = 0;

  rows.forEach((row) => {
    const amount = Number(row.amount) || 0;
    total += amount;
    largest = Math.max(largest, amount);
    byCampaign[row.campaign] = (byCampaign[row.campaign] || 0) + amount;
    const month = String(row.date).slice(0, 7);
    byMonth[month] = (byMonth[month] || 0) + amount;
  });

  return {
    total,
    largest,
    count: rows.length,
    average: rows.length ? total / rows.length : 0,
    byCampaign,
    byMonth
  };
}

/* A collection that React can subscribe to. getSnapshot returns the same array
   reference until something writes, which is what useSyncExternalStore needs to
   stop re-rendering. */
const EMPTY = [];

export function createCollection(name, seed) {
  const listeners = new Set();
  let loaded = false;
  let current = EMPTY;
  let server = null;

  function ensure() {
    if (loaded) return current;
    loaded = true;
    const saved = read(name, null);
    if (Array.isArray(saved)) {
      current = saved;
      return current;
    }
    const seeded = seed();
    current = seeded;
    write(name, seeded);
    return current;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function set(next) {
    const saved = write(name, next);
    current = next;
    loaded = true;
    listeners.forEach((listener) => listener());
    return saved;
  }

  return {
    subscribe,
    getSnapshot: ensure,
    /* The export is written with no browser behind it, so the first paint comes
       from the seeds rather than an empty list: the published admin/*.html
       carries the register it would seed, and hydration swaps in whatever is
       saved once localStorage is readable. The cache keeps the reference stable
       across renders, which is what useSyncExternalStore compares. */
    getServerSnapshot() {
      if (!server) server = seed();
      return server;
    },
    get: ensure,
    replace: set,
    /* The legacy pages put a new record at the top of the register. */
    prepend(record) {
      return set([record, ...ensure()]);
    },
    update(id, patch) {
      return set(
        ensure().map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    }
  };
}

export const students = createCollection("students", seedStudents);
export const applications = createCollection("applications", seedApplications);
export const messages = createCollection("messages", seedMessages);
export const donations = createCollection("donations", seedDonations);
