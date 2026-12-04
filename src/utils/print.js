/** Small helpers for the printouts (components/print). */

export const rupees = (value) => `₹${Math.round(Number(value) || 0).toLocaleString("en-IN")}`;

export const printDate = () =>
  new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** "shop.kreedum.com/categories/treadmills?brand=aerofit" — the page address. */
export function shortLink() {
  return `${window.location.host}${window.location.pathname}${window.location.search}`;
}

/** Waits (up to a few seconds) for the photos in the printout to load. */
export function printImagesReady(timeout = 4000) {
  const images = [...document.querySelectorAll(".print-sheet img")].filter((img) => !img.complete);
  const loaded = Promise.all(
    images.map((img) => new Promise((resolve) => {
      img.addEventListener("load", resolve, { once: true });
      img.addEventListener("error", resolve, { once: true });
    }))
  );
  return Promise.race([loaded, new Promise((resolve) => setTimeout(resolve, timeout))]);
}

/** ["Brand: Aerofit, Cockatoo", "Up to ₹1,58,800", "Sorted: Price: Low to High"] for the printout. */
export function filterDetails({ filters, facets, sort, sortOptions = [], defaultSort }) {
  const details = [];
  if (filters?.brands?.length) {
    const name = (slug) => facets?.brands?.find((b) => b.slug === slug)?.name || slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    details.push(`Brand: ${filters.brands.map(name).join(", ")}`);
  }
  const { minPrice, maxPrice } = filters || {};
  if (minPrice != null && maxPrice != null) details.push(`${rupees(minPrice)} – ${rupees(maxPrice)}`);
  else if (maxPrice != null) details.push(`Up to ${rupees(maxPrice)}`);
  else if (minPrice != null) details.push(`From ${rupees(minPrice)}`);
  if (sort && sort !== defaultSort) {
    const label = sortOptions.find((option) => option.value === sort)?.label;
    if (label) details.push(`Sorted: ${label}`);
  }
  return details;
}
