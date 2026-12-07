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

/* A collection that React can subscribe to. getSnapshot returns the same array
   reference until something writes, which is what useSyncExternalStore needs to
   stop re-rendering. */
const EMPTY = [];

export function createCollection(name, seed) {
  const listeners = new Set();
  let loaded = false;
  let current = EMPTY;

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
    getServerSnapshot: () => EMPTY,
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
