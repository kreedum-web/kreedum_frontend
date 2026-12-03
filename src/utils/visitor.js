/**
 * A random id for this browser, kept in localStorage. Lets the admin
 * dashboard count visitors (Traffic page) and see that two WhatsApp clicks
 * came from the same person. Holds no personal details.
 */
const VISITOR_KEY = "kreedum_visitor";

export function visitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = crypto.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

/**
 * A random id for this visit: same tab, until 30 minutes without opening a
 * page. Lets the Traffic page show time spent per visit and pages per visit.
 */
const VISIT_KEY = "kreedum_visit";
const VISIT_GAP_MS = 30 * 60 * 1000;

export function visitId() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(VISIT_KEY) || "null");
    const now = Date.now();
    const id =
      saved?.id && now - saved.at < VISIT_GAP_MS
        ? saved.id
        : crypto.randomUUID?.() || `${now.toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    sessionStorage.setItem(VISIT_KEY, JSON.stringify({ id, at: now }));
    return id;
  } catch {
    return "";
  }
}
