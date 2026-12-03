import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { visitId, visitorId } from "@/utils/visitor";

/**
 * Counts each page the customer opens, and how long it was on screen, for
 * the admin dashboard's Traffic page (POST /api/v1/track and /track/time).
 * Sends only random browser / visit ids, the page address (no ?query), the
 * site they came from and the seconds spent: no names or contact details.
 * (The server works out the region from the connection, see the backend.)
 * Never slows the page down or shows errors.
 */
const MAX_PAGE_MS = 30 * 60 * 1000;

export default function PageViewTracker() {
  const { pathname } = useLocation();
  const firstView = useRef(true);
  // The page on screen: its view id (from the server), time counted so far,
  // and since when it has been in view (null while the tab is hidden).
  const page = useRef({ id: null, visitor: "", ms: 0, since: null });

  // Time on the page so far, sent with sendBeacon: works while the tab closes.
  const sendTime = () => {
    const base = import.meta.env.VITE_API_BASE_URL;
    const current = page.current;
    const ms = Math.min(current.ms + (current.since ? Date.now() - current.since : 0), MAX_PAGE_MS);
    if (!base || !current.id || ms < 1000) return;
    const body = JSON.stringify({ id: current.id, visitorId: current.visitor, ms: Math.round(ms) });
    try {
      // Plain text: the browser can send it to the API without asking first.
      if (!navigator.sendBeacon?.(`${base}/track/time`, new Blob([body], { type: "text/plain" }))) {
        fetch(`${base}/track/time`, { method: "POST", headers: { "Content-Type": "text/plain" }, body, keepalive: true }).catch(() => {});
      }
    } catch {
      // tracking only
    }
  };

  // Tab hidden / shown / closed: pause the clock and report; resume.
  useEffect(() => {
    const onVisibility = () => {
      const current = page.current;
      if (document.visibilityState === "hidden") {
        if (current.since) current.ms += Date.now() - current.since;
        current.since = null;
        sendTime();
      } else if (!current.since) {
        current.since = Date.now();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", sendTime);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", sendTime);
    };
  }, []);

  useEffect(() => {
    const base = import.meta.env.VITE_API_BASE_URL;
    const id = visitorId();
    if (!base || !id) return;

    // Leaving the previous page: report its time, start the clock for this one.
    sendTime();
    const current = { id: null, visitor: id, ms: 0, since: document.visibilityState === "hidden" ? null : Date.now() };
    page.current = current;

    const body = JSON.stringify({
      visitorId: id,
      sessionId: visitId(),
      path: pathname,
      // Where they came from: only meaningful for the first page of the visit.
      referrer: firstView.current ? document.referrer : "",
      signedIn: Boolean(localStorage.getItem("kreedum_token")),
    });
    firstView.current = false;

    fetch(`${base}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (data?.id && page.current === current) current.id = data.id;
      })
      .catch(() => {});
  }, [pathname]);

  return null;
}
