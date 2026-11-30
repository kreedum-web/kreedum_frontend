import { useSyncExternalStore } from "react";

/**
 * The store's contact details, used everywhere on the site (footer, contact
 * page, WhatsApp / call buttons, forms, policies).
 *
 * They're changed in the admin (Website content › Contact details) and come
 * with the site content (GET /site, see ContactSync). Until that answer
 * arrives, the last ones seen on this device are used, else these.
 */
const DEFAULT_CONTACT = {
  phone: "+91 75700 02458",
  phoneTel: "+917570002458",
  whatsappNumber: "917570002458",
  email: "kreedumsports.official@gmail.com",
  address: "Upper ground floor, Krishna Plaza, Nazirabad Road, Aminabad, Lucknow - 226018",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Krishna%20Plaza%20Nazirabad%20Road%20Aminabad%20Lucknow%20226018",
  hours: "",
  stores: [
    {
      name: "Kreedum International Pvt. Ltd.",
      category: "Fitness machines · Play courts · Sports infrastructure",
      address: "Upper ground floor, Krishna Plaza, Nazirabad Road, Aminabad, Lucknow - 226018",
      phone: "+91 75700 02458",
      phoneTel: "+917570002458",
      hours: "Monday–Sunday: 10:30 AM–9:00 PM\nThursday: till 7:00 PM",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Krishna%20Plaza%20Nazirabad%20Road%20Aminabad%20Lucknow%20226018",
    },
    {
      name: "Sports Line",
      category: "Sports goods · Clothing · Footwear",
      address: "Upper ground floor, Lucknow Plaza, Nazirabad Road, Aminabad, Lucknow - 226018",
      phone: "+91 80819 79754",
      phoneTel: "+918081979754",
      hours: "Monday–Sunday: 10:30 AM–9:00 PM\nThursday: till 7:00 PM",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Lucknow%20Plaza%20Nazirabad%20Road%20Aminabad%20Lucknow%20226018",
    },
  ],
  social: {
    facebook: "https://facebook.com/kreedumsports",
    instagram: "https://www.instagram.com/kreedum_official/",
    linkedin: "https://www.linkedin.com/company/kreedum-international-pvt-ltd/",
    x: "https://x.com/kreedumsports",
    youtube: "https://youtube.com/@kreedum",
  },
};

/** The built-in details (to spot them inside long policy texts). */
export const BUILT_IN_CONTACT = DEFAULT_CONTACT;

const STORAGE_KEY = "kreedum_contact";
const listeners = new Set();

function merge(remote) {
  if (!remote || typeof remote !== "object") return DEFAULT_CONTACT;
  return {
    ...DEFAULT_CONTACT,
    ...Object.fromEntries(Object.entries(remote).filter(([, v]) => v !== undefined && v !== null)),
    social: { ...DEFAULT_CONTACT.social, ...(remote.social || {}) },
    stores: Array.isArray(remote.stores) ? remote.stores : DEFAULT_CONTACT.stores,
  };
}

let current = (() => {
  try {
    return merge(JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"));
  } catch {
    return DEFAULT_CONTACT;
  }
})();

/** Called with the details from the server. */
export function setContact(remote) {
  const next = merge(remote);
  if (JSON.stringify(next) === JSON.stringify(current)) return;
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(remote));
  } catch {
    // private mode etc.: fine, just not remembered
  }
  listeners.forEach((listener) => listener());
}

/** The current details, outside React (e.g. when a button is clicked). */
export const getContact = () => current;

/** The current details in a component; it updates when they change. */
export function useContact() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => current
  );
}

/**
 * For long texts written with the built-in details (privacy policy, terms):
 * swaps them for the current ones. Returns fix(text).
 */
export function useContactText() {
  const contact = useContact();
  return (text) =>
    typeof text !== "string"
      ? text
      : text
          .replaceAll(DEFAULT_CONTACT.email, contact.email)
          .replaceAll(DEFAULT_CONTACT.phone, contact.phone)
          .replaceAll(DEFAULT_CONTACT.address, contact.address);
}

/** WhatsApp chat link with an optional message typed in. */
export const whatsappLink = (text = "") =>
  `https://wa.me/${current.whatsappNumber}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** Shown in the homepage numbers. Update as the business grows. */
export const HAPPY_CUSTOMERS = 5000;
